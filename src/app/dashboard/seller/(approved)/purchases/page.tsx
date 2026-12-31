import { DashboardHeader } from "@/components/DashboardShell";
import OrdersPanel from "@/components/OrdersPanel";

export const dynamic = "force-dynamic";

export default function SellerPurchasesPage() {
  return (
    <div>
      <DashboardHeader
        eyebrow="Purchases"
        title="My Purchases"
        description="Sellers can shop too. Orders you place as a buyer appear here, with delivery confirmation and reviews."
      />
      <OrdersPanel
        mode="buyer"
        emptyTitle="No purchases yet"
        emptyDescription="When you buy something on Bechedaw — as a buyer or while selling — your orders will show up here."
      />
    </div>
  );
}
