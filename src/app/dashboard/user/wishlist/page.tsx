import { DashboardHeader } from "@/components/DashboardShell";
import WishlistPanel from "@/components/WishlistPanel";

export const dynamic = "force-dynamic";

export default function UserWishlistPage() {
  return (
    <div>
      <DashboardHeader
        eyebrow="Saved items"
        title="My Wishlist"
        description="Items you've saved for later. Listings that are sold or removed are automatically hidden."
      />
      <WishlistPanel />
    </div>
  );
}
