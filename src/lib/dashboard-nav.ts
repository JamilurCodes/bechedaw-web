import type { ShellNavItem } from "@/components/DashboardShell";
import type { SessionUser } from "./session";

type NavUser = Pick<SessionUser, "role" | "sellerStatus">;

const NOTIFICATIONS_ITEM: ShellNavItem = {
  href: "/dashboard/notifications",
  label: "Notifications",
  icon: "notifications",
};

const ADMIN_NAV: ShellNavItem[] = [
  { href: "/dashboard/admin", label: "Overview", icon: "overview", exact: true },
  { href: "/dashboard/admin/users", label: "Users", icon: "users" },
  { href: "/dashboard/admin/sellers", label: "Sellers", icon: "sellers" },
  { href: "/dashboard/admin/listings", label: "Listings", icon: "listings" },
  { href: "/dashboard/admin/categories", label: "Categories", icon: "categories" },
  { href: "/dashboard/admin/orders", label: "Orders", icon: "orders" },
  { href: "/dashboard/admin/transactions", label: "Transactions", icon: "transactions" },
  { href: "/dashboard/admin/reviews", label: "Reviews", icon: "reviews" },
  NOTIFICATIONS_ITEM,
];

const SELLER_NAV: ShellNavItem[] = [
  { href: "/dashboard/seller", label: "Overview", icon: "overview", exact: true },
  { href: "/dashboard/seller/listings", label: "My Listings", icon: "listings" },
  { href: "/dashboard/seller/sales", label: "Sales", icon: "sales" },
  { href: "/dashboard/seller/purchases", label: "My Purchases", icon: "purchases" },
  { href: "/dashboard/seller/profile", label: "Profile Settings", icon: "profile" },
  NOTIFICATIONS_ITEM,
];

/** Sidebar navigation shared by role layouts and the common notifications page. */
export function dashboardNavFor(user: NavUser): ShellNavItem[] {
  if (user.role === "admin") return ADMIN_NAV;
  if (user.role === "seller" && user.sellerStatus === "approved") return SELLER_NAV;

  const nav: ShellNavItem[] = [
    { href: "/dashboard/user", label: "Overview", icon: "overview", exact: true },
    { href: "/dashboard/user/orders", label: "My Orders", icon: "orders" },
    { href: "/dashboard/user/wishlist", label: "Wishlist", icon: "wishlist" },
    { href: "/dashboard/user/reviews", label: "My Reviews", icon: "reviews" },
    { href: "/dashboard/user/profile", label: "Profile Settings", icon: "profile" },
  ];
  if (user.role === "seller") {
    nav.push({ href: "/dashboard/seller/status", label: "Seller Application", icon: "seller" });
  }
  nav.push(NOTIFICATIONS_ITEM);
  return nav;
}

export function dashboardRoleLabel(user: NavUser): string {
  if (user.role === "admin") return "Administrator";
  if (user.role === "seller") {
    if (user.sellerStatus === "approved") return "Approved seller";
    return `Seller — ${user.sellerStatus || "pending"}`;
  }
  return "Buyer account";
}
