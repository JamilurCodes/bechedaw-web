import DashboardShell, { DashboardHeader } from "@/components/DashboardShell";
import NotificationsPanel from "@/components/NotificationsPanel";
import { dashboardNavFor, dashboardRoleLabel } from "@/lib/dashboard-nav";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function DashboardNotificationsPage() {
  const user = await requireUser("/dashboard/notifications");

  return (
    <DashboardShell
      nav={dashboardNavFor(user)}
      user={{ name: user.name, email: user.email, image: user.image || null, roleLabel: dashboardRoleLabel(user) }}
    >
      <div className="mx-auto max-w-4xl">
        <DashboardHeader
          eyebrow="Inbox"
          title="Notifications"
          description="Updates about your orders, payments, listings and seller application."
        />
        <NotificationsPanel />
      </div>
    </DashboardShell>
  );
}
