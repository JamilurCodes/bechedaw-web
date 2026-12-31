import { DashboardHeader } from "@/components/DashboardShell";
import AdminReviewsPanel from "@/components/admin/AdminReviewsPanel";

export const dynamic = "force-dynamic";

export default function AdminReviewsPage() {
  return (
    <div>
      <DashboardHeader
        eyebrow="Community"
        title="Reviews"
        description="Moderate buyer reviews. Deleting a review recalculates the listing's average rating."
      />
      <AdminReviewsPanel />
    </div>
  );
}
