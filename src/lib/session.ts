import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

export type Role = "admin" | "user" | "seller";
export type SellerStatus = "pending" | "approved" | "rejected" | null;

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role: Role;
  sellerStatus?: SellerStatus;
  isBanned?: boolean;
  phone?: string;
  address?: string;
  businessName?: string;
};

export type ServerSession = {
  user: SessionUser;
  session: { id: string; expiresAt: Date | string };
};

/**
 * Read the Better Auth session on the server.
 * Returns `null` when there is no valid session; throws on infrastructure
 * failures so callers can distinguish "signed out" from "auth lookup failed".
 */
export async function getServerSession(): Promise<ServerSession | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return null;
  return session as unknown as ServerSession;
}

/** Safe internal return path only — never allow open redirects. */
export function safeNextPath(value: string | null | undefined, fallback = "/dashboard"): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return fallback;
  if (trimmed.includes("\\") || trimmed.includes("\n") || trimmed.includes("\r")) return fallback;
  if (trimmed.length > 300) return fallback;
  return trimmed;
}

export function dashboardHomeFor(user: Pick<SessionUser, "role" | "sellerStatus">): string {
  if (user.role === "admin") return "/dashboard/admin";
  if (user.role === "seller") {
    return user.sellerStatus === "approved" ? "/dashboard/seller" : "/dashboard/seller/status";
  }
  return "/dashboard/user";
}

/**
 * Server-side guard for layouts/pages. `nextPath` is where to return after login.
 * Banned accounts and wrong roles are redirected to explanatory pages.
 */
export async function requireUser(nextPath = "/dashboard"): Promise<SessionUser> {
  const session = await getServerSession();
  if (!session) {
    redirect(`/login?next=${encodeURIComponent(safeNextPath(nextPath))}`);
  }
  if (session.user.isBanned) {
    redirect("/unauthorized?reason=banned");
  }
  return session.user;
}
