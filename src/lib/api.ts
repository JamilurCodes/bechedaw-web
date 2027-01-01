"use client";

/**
 * Browser → same-origin Next rewrite (`/api/backend/*` → Express `/api/*`).
 *
 * Auth model:
 *  - Better Auth session lives in an HttpOnly cookie owned by Next (`/api/auth/*`).
 *  - Express only accepts short-lived JWTs. We fetch one from `/api/auth/token`
 *    on demand and keep it in memory (never localStorage).
 *  - Payment/verification errors NEVER clear the Better Auth session here.
 */

export class ApiError extends Error {
  status: number;
  code: string;
  details?: Array<{ path: string; message: string }>;

  constructor(status: number, message: string, code = "ERROR", details?: Array<{ path: string; message: string }>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }

  get isAuthError() {
    return this.status === 401;
  }

  get isForbidden() {
    return this.status === 403;
  }

  get isNetworkError() {
    return this.status === 0;
  }

  get isServerError() {
    return this.status >= 500;
  }
}

type TokenCache = { token: string; expiresAt: number } | null;
let tokenCache: TokenCache = null;
let tokenRequest: Promise<string> | null = null;

function decodeExp(token: string): number {
  try {
    const part = token.split(".")[1];
    if (!part) return 0;
    const json = JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/")));
    return typeof json.exp === "number" ? json.exp * 1000 : 0;
  } catch {
    return 0;
  }
}

async function fetchFreshToken(): Promise<string> {
  const response = await fetch("/api/auth/token", {
    method: "GET",
    credentials: "include",
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (response.status === 401 || response.status === 403) {
    tokenCache = null;
    throw new ApiError(response.status, "Please sign in to continue.", "UNAUTHORIZED");
  }
  if (!response.ok) {
    throw new ApiError(response.status, "Could not confirm your session. Please try again.", "SESSION_ERROR");
  }
  const payload = (await response.json()) as { token?: string };
  if (!payload.token) {
    throw new ApiError(401, "Please sign in to continue.", "UNAUTHORIZED");
  }
  tokenCache = { token: payload.token, expiresAt: decodeExp(payload.token) || Date.now() + 10 * 60 * 1000 };
  return payload.token;
}

/** Get a cached, unexpired JWT; refreshes shortly before expiry. */
export async function getAuthToken({ force = false }: { force?: boolean } = {}): Promise<string> {
  if (!force && tokenCache && tokenCache.expiresAt - 30_000 > Date.now()) {
    return tokenCache.token;
  }
  if (!tokenRequest) {
    tokenRequest = fetchFreshToken().finally(() => {
      tokenRequest = null;
    });
  }
  return tokenRequest;
}

export function clearAuthTokenCache() {
  tokenCache = null;
}

type AuthMode = "required" | "optional" | "none";

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  auth?: AuthMode;
  query?: Record<string, string | number | boolean | undefined | null>;
};

function buildUrl(path: string, query?: RequestOptions["query"]): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  const params = new URLSearchParams();
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === "") continue;
      params.set(key, String(value));
    }
  }
  const qs = params.toString();
  return `/api/backend${normalized}${qs ? `?${qs}` : ""}`;
}

async function parseError(response: Response): Promise<ApiError> {
  let payload: { error?: { code?: string; message?: string; details?: Array<{ path: string; message: string }> } } | null = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  const error = payload?.error;
  const fallback =
    response.status === 401
      ? "Please sign in to continue."
      : response.status === 403
        ? "You do not have permission to do that."
        : response.status === 404
          ? "The requested resource was not found."
          : response.status === 429
            ? "Too many requests. Please slow down and try again shortly."
            : response.status >= 500
              ? "The server had a problem handling this request. Please try again."
              : "Request failed.";
  return new ApiError(response.status, error?.message || fallback, error?.code || "ERROR", error?.details);
}

/**
 * Core JSON request helper.
 * `auth: "optional"` (default) attaches a JWT when signed in and otherwise
 * proceeds anonymously (public endpoints). `auth: "required"` throws 401 when
 * no session token can be obtained.
 */
export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, auth = "optional", query, headers, ...rest } = options;
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;

  const send = async (forceToken: boolean) => {
    const finalHeaders = new Headers(headers);
    finalHeaders.set("Accept", "application/json");
    if (body !== undefined && !isForm && !finalHeaders.has("Content-Type")) {
      finalHeaders.set("Content-Type", "application/json");
    }

    if (auth !== "none") {
      try {
        const token = await getAuthToken({ force: forceToken });
        finalHeaders.set("Authorization", `Bearer ${token}`);
      } catch (error) {
        if (auth === "required") throw error;
      }
    }

    let response: Response;
    try {
      response = await fetch(buildUrl(path, query), {
        ...rest,
        headers: finalHeaders,
        credentials: "include",
        cache: "no-store",
        body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
      });
    } catch (error) {
      if (error && typeof error === "object" && "name" in error && error.name === "AbortError") {
        throw error;
      }
      throw new ApiError(
        0,
        "We couldn't reach the Bechedaw server. Check your connection and try again.",
        "NETWORK_ERROR",
      );
    }
    return response;
  };

  let response = await send(false);
  // An expired/rotated JWT (fast clock skew, key rotation) gets exactly one refresh retry.
  if (response.status === 401 && auth !== "none") {
    clearAuthTokenCache();
    try {
      response = await send(true);
    } catch (error) {
      if (auth === "required") throw error;
    }
  }
  if (!response.ok) throw await parseError(response);
  if (response.status === 204) return undefined as T;
  const payload = (await response.json()) as { success?: boolean; data?: T };
  return payload.data as T;
}

/** Download an authenticated binary response (e.g. the PDF receipt). */
export async function apiDownload(path: string, filename: string): Promise<void> {
  const send = async (forceToken: boolean) => {
    const headers = new Headers();
    try {
      headers.set("Authorization", `Bearer ${await getAuthToken({ force: forceToken })}`);
    } catch (error) {
      throw error instanceof ApiError ? error : new ApiError(401, "Please sign in to continue.", "UNAUTHORIZED");
    }
    try {
      return await fetch(buildUrl(path), { headers, credentials: "include", cache: "no-store" });
    } catch {
      throw new ApiError(0, "We couldn't reach the Bechedaw server. Please try again.", "NETWORK_ERROR");
    }
  };
  let response = await send(false);
  if (response.status === 401) {
    clearAuthTokenCache();
    response = await send(true);
  }
  if (!response.ok) throw await parseError(response);
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Small helper for crafting query strings in links. */
export function withQuery(path: string, params: Record<string, string | number | undefined | null>): string {
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    search.set(k, String(v));
  }
  const qs = search.toString();
  return qs ? `${path}?${qs}` : path;
}
