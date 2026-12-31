import { redirect } from "next/navigation";
import { dashboardHomeFor, requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function DashboardIndexPage() {
  const user = await requireUser("/dashboard");
  redirect(dashboardHomeFor(user));
}
