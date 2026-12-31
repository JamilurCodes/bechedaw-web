import BuyerOverviewPanel from "@/components/BuyerOverview";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function UserDashboardPage() {
  const user = await requireUser("/dashboard/user");
  return <BuyerOverviewPanel becomeSellerHref={user.role === "user" ? "/become-seller" : undefined} />;
}
