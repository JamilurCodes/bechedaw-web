import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import DashboardShell from "@/components/DashboardShell";
import { dashboardNavFor, dashboardRoleLabel } from "@/lib/dashboard-nav";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

/**
 * Independent server-side guard for the approved-seller area.
 * - Not a seller → /unauthorized
 * - Seller not yet approved → seller status page
 */
export default async function ApprovedSellerLayout({ children }: { children: ReactNode }) {
  const user = await requireUser("/dashboard/seller");
  if (user.role === "admin") redirect("/dashboard/admin");
  if (user.role !== "seller") redirect("/unauthorized");
  if (user.sellerStatus !== "approved") redirect("/dashboard/seller/status");

  return (
    <DashboardShell
      nav={dashboardNavFor(user)}
      user={{ name: user.name, email: user.email, image: user.image || null, roleLabel: dashboardRoleLabel(user) }}
    >
      {children}
    </DashboardShell>
  );
}
