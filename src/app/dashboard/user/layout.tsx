import type { ReactNode } from "react";
import DashboardShell from "@/components/DashboardShell";
import { dashboardNavFor, dashboardRoleLabel } from "@/lib/dashboard-nav";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function UserDashboardLayout({ children }: { children: ReactNode }) {
  const user = await requireUser("/dashboard/user");

  return (
    <DashboardShell
      nav={dashboardNavFor(user)}
      user={{ name: user.name, email: user.email, image: user.image || null, roleLabel: dashboardRoleLabel(user) }}
    >
      {children}
    </DashboardShell>
  );
}
