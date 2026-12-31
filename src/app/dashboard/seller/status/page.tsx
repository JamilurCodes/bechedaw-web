import { redirect } from "next/navigation";
import { DashboardHeader } from "@/components/DashboardShell";
import SellerStatusPanel from "@/components/SellerStatusPanel";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function SellerStatusPage() {
  const user = await requireUser("/dashboard/seller/status");
  if (user.role === "admin") redirect("/dashboard/admin");
  if (user.role !== "seller") redirect("/unauthorized");

  return (
    <div className="container-page py-8">
      <div className="mx-auto max-w-4xl">
        <DashboardHeader
          eyebrow="Seller onboarding"
          title="Seller application status"
          description="Track your seller account review. You'll be notified here once an admin makes a decision."
        />
        <SellerStatusPanel businessName={user.businessName} businessDescription={undefined} />
      </div>
    </div>
  );
}
