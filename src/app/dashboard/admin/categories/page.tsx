import { DashboardHeader } from "@/components/DashboardShell";
import AdminCategoriesPanel from "@/components/admin/AdminCategoriesPanel";

export const dynamic = "force-dynamic";

export default function AdminCategoriesPage() {
  return (
    <div>
      <DashboardHeader
        eyebrow="Catalog"
        title="Categories"
        description="Create, rename, hide or remove the categories that organise Bechedaw listings."
      />
      <AdminCategoriesPanel />
    </div>
  );
}
