import { NextResponse, type NextRequest } from "next/server";

/**
 * Next.js 16 Proxy (formerly middleware).
 *
 * Defence-in-depth layer 1 of 3 (proxy → server layouts → Express API):
 *  - Unauthenticated visitors to private routes are sent to /login?next=...
 *  - Signed-in users are redirected away from /login and /register.
 *  - Role/seller-status gates mirror the server layout guards.
 *  - An auth-service lookup failure is shown as /session-error instead of a
 *    misleading "signed out" redirect, and NEVER clears the session cookie.
 */

const AUTH_URL = (process.env.BETTER_AUTH_URL || "http://localhost:3000").replace(/\/+$/, "");
const SESSION_COOKIE_NAMES = [
  "better-auth.session_token",
  "__Secure-better-auth.session_token",
  "better-auth.session_data",
  "__Secure-better-auth.session_data",
];

const SELLER_STATUS_ALLOWED = /^\/dashboard\/seller\/status\/?$/;
const SELLER_APPROVED_AREA = /^\/dashboard\/seller(\/|$)/;
const ADMIN_AREA = /^\/dashboard\/admin(\/|$)/;
const USER_AREA = /^\/dashboard\/user(\/|$)/;

type ProxyUser = {
  role?: string;
  sellerStatus?: string | null;
  isBanned?: boolean;
};

type SessionPayload = { user?: ProxyUser };

function safeNext(value: string | null | undefined): string | null {
  if (!value || typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return null;
  if (trimmed.includes("\\") || trimmed.length > 300) return null;
  return trimmed;
}

function hasSessionCookie(request: NextRequest): boolean {
  return SESSION_COOKIE_NAMES.some((name) => Boolean(request.cookies.get(name)?.value));
}

function clearSessionCookies(response: NextResponse): NextResponse {
  for (const name of SESSION_COOKIE_NAMES) {
    try {
      response.cookies.delete(name);
    } catch {
      // ignore — deletion is best-effort for stale cookies only
    }
  }
  return response;
}

function homeFor(user: { role?: string; sellerStatus?: string | null }): string {
  if (user.role === "admin") return "/dashboard/admin";
  if (user.role === "seller") {
    return user.sellerStatus === "approved" ? "/dashboard/seller" : "/dashboard/seller/status";
  }
  return "/dashboard/user";
}

async function lookupSession(request: NextRequest): Promise<SessionPayload | null> {
  const cookie = request.headers.get("cookie") || "";
  const response = await fetch(`${AUTH_URL}/api/auth/get-session`, {
    method: "GET",
    headers: {
      cookie,
      accept: "application/json",
      origin: AUTH_URL,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(6000),
  });
  if (response.status === 401 || response.status === 403) return null;
  if (!response.ok) throw new Error(`Session lookup failed with status ${response.status}`);
  const payload: unknown = await response.json().catch(() => null);
  if (!payload || typeof payload !== "object" || !("user" in payload)) return null;
  const user = (payload as { user?: unknown }).user;
  if (!user || typeof user !== "object") return null;
  return { user: user as ProxyUser };
}

function redirectTo(
  request: NextRequest,
  pathname: string,
  params?: Record<string, string | null | undefined>,
): NextResponse {
  const url = new URL(pathname, request.url);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value) url.searchParams.set(key, value);
    }
  }
  return NextResponse.redirect(url);
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname, search } = request.nextUrl;
  const fullPath = `${pathname}${search}`;
  const isAuthPage = pathname === "/login" || pathname === "/register";

  // Fast path: no session cookie at all → definitely signed out, no lookup needed.
  if (!hasSessionCookie(request)) {
    if (isAuthPage) return NextResponse.next();
    return redirectTo(request, "/login", { next: fullPath });
  }

  let session: SessionPayload | null;
  try {
    session = await lookupSession(request);
  } catch {
    // Auth infrastructure unreachable: never claim the user is signed out and
    // never clear cookies. Show a retry page for private routes; allow auth pages.
    if (isAuthPage) return NextResponse.next();
    const url = new URL("/session-error", request.url);
    url.searchParams.set("next", fullPath);
    return NextResponse.rewrite(url);
  }

  if (!session) {
    if (isAuthPage) {
      // Stale cookie on a public auth page: just let the page render.
      return NextResponse.next();
    }
    const response = redirectTo(request, "/login", { next: fullPath });
    return clearSessionCookies(response);
  }

  const user: ProxyUser = session.user || {};
  const role = user.role || "user";

  if (user.isBanned) {
    if (pathname.startsWith("/unauthorized")) return NextResponse.next();
    return redirectTo(request, "/unauthorized", { reason: "banned" });
  }

  if (isAuthPage) {
    const next = safeNext(request.nextUrl.searchParams.get("next"));
    return redirectTo(request, next || homeFor({ role, sellerStatus: user.sellerStatus }));
  }

  if (pathname === "/become-seller") {
    if (role === "seller") return redirectTo(request, homeFor({ role, sellerStatus: user.sellerStatus }));
    if (role === "admin") return redirectTo(request, "/dashboard/admin");
    return NextResponse.next();
  }

  if (pathname === "/dashboard" || pathname === "/dashboard/") {
    return redirectTo(request, homeFor({ role, sellerStatus: user.sellerStatus }));
  }

  if (ADMIN_AREA.test(pathname)) {
    if (role !== "admin") return redirectTo(request, "/unauthorized");
    return NextResponse.next();
  }

  if (SELLER_APPROVED_AREA.test(pathname) && !SELLER_STATUS_ALLOWED.test(pathname)) {
    if (role === "admin") return redirectTo(request, "/dashboard/admin");
    if (role !== "seller") return redirectTo(request, "/unauthorized");
    if (user.sellerStatus !== "approved") return redirectTo(request, "/dashboard/seller/status");
    return NextResponse.next();
  }

  if (pathname.startsWith("/dashboard/seller/status")) {
    if (role === "admin") return redirectTo(request, "/dashboard/admin");
    if (role !== "seller") return redirectTo(request, "/unauthorized");
    return NextResponse.next();
  }

  if (USER_AREA.test(pathname)) {
    // Every active account (buyers, sellers, admins) can shop and manage purchases.
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/checkout/:path*",
    "/payment/success",
    "/payment/cancel",
    "/become-seller",
    "/login",
    "/register",
  ],
};
