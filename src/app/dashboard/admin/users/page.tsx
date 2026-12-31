import { DashboardHeader } from "@/components/DashboardShell";
import AdminUsersPanel from "@/components/admin/AdminUsersPanel";

export const dynamic = "force-dynamic";

export default function AdminUsersPage() {
  return (
    <div>
      <DashboardHeader
        eyebrow="Community"
        title="Users"
        description="Search members, review account activity, promote buyers to sellers, and ban or unban accounts."
      />
      <AdminUsersPanel />
    </div>
  );
}
