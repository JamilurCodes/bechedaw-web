import { DashboardHeader } from "@/components/DashboardShell";
import OrdersPanel from "@/components/OrdersPanel";

export const dynamic = "force-dynamic";

export default function SellerSalesPage() {
  return (
    <div>
      <DashboardHeader
        eyebrow="Sales"
        title="My Sales"
        description="Orders for your listings. Paid orders are ready to ship — open an order to mark it as shipped."
      />
      <OrdersPanel mode="seller" />
    </div>
  );
}
