import { DashboardHeader } from "@/components/DashboardShell";
import ListingForm, { ListingFormBackLink } from "@/components/ListingForm";

export const dynamic = "force-dynamic";

export default function SellerCreateListingPage() {
  return (
    <div>
      <DashboardHeader
        eyebrow="Sell an item"
        title="Create a listing"
        description="Describe the item, add clear photos and set your price. Listings go live after an admin approves them."
        action={<ListingFormBackLink />}
      />
      <ListingForm mode="create" />
    </div>
  );
}
