import { DashboardHeader } from "@/components/DashboardShell";
import SellerListingsPanel from "@/components/SellerListingsPanel";

export const dynamic = "force-dynamic";

export default async function SellerListingsPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string }>;
}) {
  const { created } = await searchParams;
  return (
    <div>
      <DashboardHeader
        eyebrow="Inventory"
        title="My Listings"
        description="Manage your listings. Edits send a listing back to moderation before it goes live again."
      />
      <SellerListingsPanel justCreated={created === "1"} />
    </div>
  );
}
