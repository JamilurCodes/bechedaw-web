import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import DashboardShell from "@/components/DashboardShell";
import { dashboardNavFor, dashboardRoleLabel } from "@/lib/dashboard-nav";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

/** Independent server-side guard for the admin area. */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireUser("/dashboard/admin");
  if (user.role !== "admin") redirect("/unauthorized");

  return (
    <DashboardShell
      nav={dashboardNavFor(user)}
      user={{ name: user.name, email: user.email, image: user.image || null, roleLabel: dashboardRoleLabel(user) }}
    >
      {children}
    </DashboardShell>
  );
}
