import type { ReactNode } from "react";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

/**
 * Independent server-side guard for every dashboard route (defense in depth
 * alongside `src/proxy.js`). Banned accounts are sent to the explanatory page.
 */
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  await requireUser("/dashboard");
  return <>{children}</>;
}
