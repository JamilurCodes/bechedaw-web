import { DashboardHeader } from "@/components/DashboardShell";
import MyReviewsPanel from "@/components/MyReviewsPanel";

export const dynamic = "force-dynamic";

export default function UserReviewsPage() {
  return (
    <div>
      <DashboardHeader
        eyebrow="Feedback"
        title="My Reviews"
        description="Reviews you've written for delivered orders. Each delivered, paid order can be reviewed once."
      />
      <MyReviewsPanel />
    </div>
  );
}
