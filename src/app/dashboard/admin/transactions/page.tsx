import { DashboardHeader } from "@/components/DashboardShell";
import AdminTransactionsPanel from "@/components/admin/AdminTransactionsPanel";

export const dynamic = "force-dynamic";

export default function AdminTransactionsPage() {
  return (
    <div>
      <DashboardHeader
        eyebrow="Payments"
        title="Transactions"
        description="Every Stripe payment attempt — successful, pending, failed and refunded — with settled revenue totals."
      />
      <AdminTransactionsPanel />
    </div>
  );
}
