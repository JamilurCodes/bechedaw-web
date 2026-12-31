import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import DashboardShell, { type ShellNavItem } from "@/components/DashboardShell";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

const NAV: ShellNavItem[] = [
  { href: "/dashboard/admin", label: "Overview", icon: "overview", exact: true },
  { href: "/dashboard/admin/users", label: "Users", icon: "users" },
  { href: "/dashboard/admin/sellers", label: "Sellers", icon: "sellers" },
  { href: "/dashboard/admin/listings", label: "Listings", icon: "listings" },
  { href: "/dashboard/admin/categories", label: "Categories", icon: "categories" },
  { href: "/dashboard/admin/orders", label: "Orders", icon: "orders" },
  { href: "/dashboard/admin/transactions", label: "Transactions", icon: "transactions" },
  { href: "/dashboard/admin/reviews", label: "Reviews", icon: "reviews" },
];

/** Independent server-side guard for the admin area. */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireUser("/dashboard/admin");
  if (user.role !== "admin") redirect("/unauthorized");

  return (
    <DashboardShell
      nav={NAV}
      user={{ name: user.name, email: user.email, image: user.image || null, roleLabel: "Administrator" }}
    >
      {children}
    </DashboardShell>
  );
}
