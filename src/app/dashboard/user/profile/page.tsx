import { DashboardHeader } from "@/components/DashboardShell";
import ProfileForm from "@/components/ProfileForm";

export const dynamic = "force-dynamic";

export default function UserProfilePage() {
  return (
    <div>
      <DashboardHeader
        eyebrow="Account"
        title="Profile Settings"
        description="Update your display name, photo and contact details."
      />
      <ProfileForm />
    </div>
  );
}
