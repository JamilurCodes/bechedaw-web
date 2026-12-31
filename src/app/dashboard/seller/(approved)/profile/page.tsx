import { DashboardHeader } from "@/components/DashboardShell";
import ProfileForm from "@/components/ProfileForm";

export const dynamic = "force-dynamic";

export default function SellerProfilePage() {
  return (
    <div>
      <DashboardHeader
        eyebrow="Account"
        title="Profile Settings"
        description="Update your display name, photo and contact details. Your business details were reviewed with your seller application."
      />
      <ProfileForm />
    </div>
  );
}
