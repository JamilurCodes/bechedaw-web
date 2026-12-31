"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  Bell,
  ClipboardList,
  FolderTree,
  Heart,
  LayoutDashboard,
  Package,
  ReceiptText,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  Tags,
  UserRound,
  Users,
} from "lucide-react";

export type ShellIcon =
  | "overview"
  | "orders"
  | "wishlist"
  | "reviews"
  | "seller"
  | "profile"
  | "listings"
  | "sales"
  | "purchases"
  | "users"
  | "sellers"
  | "categories"
  | "transactions"
  | "notifications";

const ICONS: Record<ShellIcon, typeof LayoutDashboard> = {
  overview: LayoutDashboard,
  orders: Package,
  wishlist: Heart,
  reviews: Star,
  seller: Store,
  profile: UserRound,
  listings: Tags,
  sales: ClipboardList,
  purchases: ShoppingBag,
  users: Users,
  sellers: ShieldCheck,
  categories: FolderTree,
  transactions: ReceiptText,
  notifications: Bell,
};

export type ShellNavItem = {
  href: string;
  label: string;
  icon: ShellIcon;
  exact?: boolean;
};

export type ShellUser = {
  name: string;
  email: string;
  image?: string | null;
  roleLabel: string;
};

export default function DashboardShell({
  nav,
  user,
  children,
}: {
  nav: ShellNavItem[];
  user: ShellUser;
  children: ReactNode;
}) {
  const pathname = usePathname() || "";
  const initials = (user.name || user.email || "U").trim().slice(0, 1).toUpperCase();

  const isActive = (item: ShellNavItem) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);

  return (
    <div className="container-page py-8">
      <div className="grid gap-6 lg:grid-cols-[250px_1fr] lg:items-start">
        <aside className="lg:sticky lg:top-24">
          <div className="card overflow-hidden">
            <div className="flex items-center gap-3 border-b border-stone-100 bg-gradient-to-br from-brand-800 to-brand-950 px-4 py-4 text-white">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/15 text-base font-bold">
                {user.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={user.image} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  initials
                )}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{user.name || "Bechedaw member"}</p>
                <p className="truncate text-xs text-brand-100/80">{user.roleLabel}</p>
              </div>
            </div>
            <nav aria-label="Dashboard navigation" className="flex gap-1 overflow-x-auto p-2 no-scrollbar lg:flex-col">
              {nav.map((item) => {
                const Icon = ICONS[item.icon];
                const active = isActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`inline-flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                      active ? "bg-brand-700 text-white shadow-sm" : "text-stone-700 hover:bg-stone-100 hover:text-stone-900"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}

export function DashboardHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow ? <p className="mb-1 text-xs font-semibold tracking-[0.16em] text-brand-700 uppercase">{eyebrow}</p> : null}
        <h1 className="font-display text-3xl font-semibold tracking-tight text-stone-900">{title}</h1>
        {description ? <p className="mt-1.5 max-w-2xl text-sm text-stone-600">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
