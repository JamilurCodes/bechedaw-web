import { DashboardHeader } from "@/components/DashboardShell";
import AdminListingsPanel from "@/components/admin/AdminListingsPanel";

export const dynamic = "force-dynamic";

export default async function AdminListingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; sellerId?: string; category?: string }>;
}) {
  const { status, sellerId, category } = await searchParams;
  return (
    <div>
      <DashboardHeader
        eyebrow="Moderation"
        title="Listings"
        description="Review new and edited listings, reject with a reason, feature standout items, or remove listings that break the rules."
      />
      <AdminListingsPanel
        initialStatus={status || ""}
        initialSellerId={sellerId || ""}
        initialCategory={category || ""}
      />
    </div>
  );
}
