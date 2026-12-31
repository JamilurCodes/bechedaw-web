import { DashboardHeader } from "@/components/DashboardShell";
import OrdersPanel from "@/components/OrdersPanel";

export const dynamic = "force-dynamic";

export default function AdminOrdersPage() {
  return (
    <div>
      <DashboardHeader
        eyebrow="Transactions"
        title="Orders"
        description="Search and filter every order on Bechedaw. Open an order to inspect its payment trail, issue a refund or download a receipt."
      />
      <OrdersPanel
        mode="admin"
        emptyTitle="No orders match these filters"
        emptyDescription="Try a different search, status or date range."
      />
    </div>
  );
}
