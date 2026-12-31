import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { DashboardHeader } from "@/components/DashboardShell";
import OrdersPanel from "@/components/OrdersPanel";
import { buttonClasses } from "@/components/ui";

export const dynamic = "force-dynamic";

export default function UserOrdersPage() {
  return (
    <div>
      <DashboardHeader
        eyebrow="Purchases"
        title="My Orders"
        description="Track payment status, confirm delivery and review items you've bought. Sellers can also shop on Bechedaw, so purchases made while selling appear here too."
        action={
          <Link href="/listings" className={buttonClasses("primary", "sm")}>
            <ShoppingBag className="h-4 w-4" aria-hidden /> Continue shopping
          </Link>
        }
      />
      <OrdersPanel mode="buyer" />
    </div>
  );
}
