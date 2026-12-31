/** Client-safe navigation helpers (no server-only imports). */

export function safeNextPath(value: string | null | undefined, fallback = ""): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return fallback;
  if (trimmed.includes("\\") || trimmed.includes("\n") || trimmed.includes("\r")) return fallback;
  if (trimmed.length > 300) return fallback;
  // Never bounce a freshly authenticated user back to an auth page.
  if (trimmed === "/login" || trimmed.startsWith("/login?") || trimmed === "/register" || trimmed.startsWith("/register?")) {
    return fallback;
  }
  return trimmed;
}

export function dashboardHomeForRole(role: string | null | undefined, sellerStatus?: string | null): string {
  if (role === "admin") return "/dashboard/admin";
  if (role === "seller") {
    return sellerStatus === "approved" ? "/dashboard/seller" : "/dashboard/seller/status";
  }
  return "/dashboard/user";
}
