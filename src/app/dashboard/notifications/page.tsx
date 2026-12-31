import { DashboardHeader } from "@/components/DashboardShell";
import NotificationsPanel from "@/components/NotificationsPanel";

export const dynamic = "force-dynamic";

export default function DashboardNotificationsPage() {
  return (
    <div className="container-page py-8">
      <div className="mx-auto max-w-4xl">
        <DashboardHeader
          eyebrow="Inbox"
          title="Notifications"
          description="Updates about your orders, payments, listings and seller application."
        />
        <NotificationsPanel />
      </div>
    </div>
  );
}
