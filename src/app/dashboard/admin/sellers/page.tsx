import { DashboardHeader } from "@/components/DashboardShell";
import AdminSellersPanel from "@/components/admin/AdminSellersPanel";

export const dynamic = "force-dynamic";

export default async function AdminSellersPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  return (
    <div>
      <DashboardHeader
        eyebrow="Sellers"
        title="Seller approvals"
        description="Review seller applications with their private verification documents, and manage seller accounts."
      />
      <AdminSellersPanel initialTab={tab === "sellers" ? "sellers" : "applications"} />
    </div>
  );
}
