/**
 * Server-side (RSC) fetch helper for PUBLIC Express endpoints only.
 * Protected data is fetched in the browser via `api.ts` with a user JWT.
 *
 * The result type deliberately distinguishes:
 *  - `not-found`   : the API definitively answered 404 (render notFound()).
 *  - `unavailable` : timeout, network failure, malformed response or 5xx
 *                    (render an error state with retry instead of pretending
 *                    the resource does not exist or that data is empty).
 */

const API_URL = (process.env.API_URL || "http://localhost:8000").replace(/\/+$/, "");
const REQUEST_TIMEOUT_MS = 8000;

export type ServerResult<T> =
  | { ok: true; data: T }
  | { ok: false; reason: "not-found"; status: 404; message: string }
  | { ok: false; reason: "unavailable"; status: number | null; message: string };

function isTimeoutError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const name = "name" in error ? String((error as { name?: unknown }).name) : "";
  if (name === "TimeoutError" || name === "AbortError") return true;
  return "code" in error && ((error as { code?: unknown }).code === 23 || (error as { code?: unknown }).code === 20);
}

export async function serverGetResult<T>(path: string): Promise<ServerResult<T>> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api${path}`, {
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    return {
      ok: false,
      reason: "unavailable",
      status: null,
      message: isTimeoutError(error)
        ? "The Bechedaw service did not respond in time."
        : "We couldn't reach the Bechedaw service. Check your connection and try again.",
    };
  }

  if (response.status === 404) {
    return { ok: false, reason: "not-found", status: 404, message: "The requested resource was not found." };
  }

  if (!response.ok) {
    return {
      ok: false,
      reason: "unavailable",
      status: response.status,
      message:
        response.status >= 500
          ? "The Bechedaw service had a problem handling this request. Please try again."
          : "The Bechedaw service could not load this data. Please try again.",
    };
  }

  try {
    const payload = (await response.json()) as { success?: boolean; data?: T } | null;
    if (!payload || typeof payload !== "object" || payload.data === undefined) {
      return {
        ok: false,
        reason: "unavailable",
        status: response.status,
        message: "The Bechedaw service returned an unexpected response. Please try again.",
      };
    }
    return { ok: true, data: payload.data };
  } catch {
    return {
      ok: false,
      reason: "unavailable",
      status: response.status,
      message: "The Bechedaw service returned an unreadable response. Please try again.",
    };
  }
}

/**
 * Unwrap a result for pages that must not render misleading empty states.
 * Throws so the route error boundary (`src/app/error.tsx`) shows a retry UI.
 */
export function unwrapServerResult<T>(result: ServerResult<T>): T {
  if (!result.ok) throw new Error(result.message);
  return result.data;
}

/**
 * Convenience helper for optional/secondary data. Returns the data when the
 * request succeeded or the endpoint legitimately answered 404, and `null` when
 * the service is unavailable so callers can decide whether to degrade or fail.
 */
export async function serverGetOptional<T>(path: string): Promise<T | null> {
  const result = await serverGetResult<T>(path);
  return result.ok ? result.data : null;
}
