import { DashboardHeader } from "@/components/DashboardShell";
import ListingForm, { ListingFormBackLink } from "@/components/ListingForm";

export const dynamic = "force-dynamic";

export default async function SellerEditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div>
      <DashboardHeader
        eyebrow="Edit listing"
        title="Edit listing"
        description="Update the details or photos. Saving sends the listing back to moderation."
        action={<ListingFormBackLink />}
      />
      <ListingForm mode="edit" listingId={id} />
    </div>
  );
}
