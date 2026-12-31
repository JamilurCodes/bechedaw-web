import type { ReactNode } from "react";
import DashboardShell, { type ShellNavItem } from "@/components/DashboardShell";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function UserDashboardLayout({ children }: { children: ReactNode }) {
  const user = await requireUser("/dashboard/user");

  const nav: ShellNavItem[] = [
    { href: "/dashboard/user", label: "Overview", icon: "overview", exact: true },
    { href: "/dashboard/user/orders", label: "My Orders", icon: "orders" },
    { href: "/dashboard/user/wishlist", label: "Wishlist", icon: "wishlist" },
    { href: "/dashboard/user/reviews", label: "My Reviews", icon: "reviews" },
    { href: "/dashboard/user/profile", label: "Profile Settings", icon: "profile" },
  ];

  if (user.role === "seller" && user.sellerStatus === "approved") {
    nav.push({ href: "/dashboard/seller", label: "Seller Dashboard", icon: "seller" });
  } else if (user.role === "seller") {
    nav.push({ href: "/dashboard/seller/status", label: "Seller Application", icon: "seller" });
  }

  const roleLabel =
    user.role === "admin"
      ? "Administrator"
      : user.role === "seller"
        ? user.sellerStatus === "approved"
          ? "Approved seller"
          : `Seller · ${user.sellerStatus || "pending"}`
        : "Buyer account";

  return (
    <DashboardShell
      nav={nav}
      user={{ name: user.name, email: user.email, image: user.image || null, roleLabel }}
    >
      {children}
    </DashboardShell>
  );
}
