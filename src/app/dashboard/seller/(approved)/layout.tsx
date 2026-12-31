import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import DashboardShell, { type ShellNavItem } from "@/components/DashboardShell";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

const NAV: ShellNavItem[] = [
  { href: "/dashboard/seller", label: "Overview", icon: "overview", exact: true },
  { href: "/dashboard/seller/listings", label: "My Listings", icon: "listings" },
  { href: "/dashboard/seller/sales", label: "Sales", icon: "sales" },
  { href: "/dashboard/seller/purchases", label: "My Purchases", icon: "purchases" },
  { href: "/dashboard/seller/profile", label: "Profile Settings", icon: "profile" },
];

/**
 * Independent server-side guard for the approved-seller area.
 * - Not a seller → /unauthorized
 * - Seller not yet approved → seller status page
 */
export default async function ApprovedSellerLayout({ children }: { children: ReactNode }) {
  const user = await requireUser("/dashboard/seller");
  if (user.role === "admin") redirect("/dashboard/admin");
  if (user.role !== "seller") redirect("/unauthorized");
  if (user.sellerStatus !== "approved") redirect("/dashboard/seller/status");

  return (
    <DashboardShell
      nav={NAV}
      user={{ name: user.name, email: user.email, image: user.image || null, roleLabel: "Approved seller" }}
    >
      {children}
    </DashboardShell>
  );
}
