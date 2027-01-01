"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Bell,
  ChevronDown,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PlusCircle,
  Search,
  ShieldCheck,
  Store,
  Tags,
  UserRound,
  X,
} from "lucide-react";
import { authClient, useSession } from "@/lib/auth-client";
import { apiFetch, clearAuthTokenCache } from "@/lib/api";
import { buttonClasses } from "./ui";

const PUBLIC_LINKS = [
  { href: "/", label: "Home" },
  { href: "/listings", label: "Browse Listings" },
  { href: "/categories", label: "Categories" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

function dashboardFor(role: string | null | undefined, sellerStatus: string | null | undefined) {
  if (role === "admin") return "/dashboard/admin";
  if (role === "seller") return sellerStatus === "approved" ? "/dashboard/seller" : "/dashboard/seller/status";
  return "/dashboard/user";
}

function dashboardLabel(role: string | null | undefined) {
  if (role === "admin") return "Admin Dashboard";
  if (role === "seller") return "Seller Dashboard";
  return "My Dashboard";
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending, refetch } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [signingOut, setSigningOut] = useState(false);
  const [search, setSearch] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);
  const userMenuTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileMenuTriggerRef = useRef<HTMLButtonElement>(null);
  const lastPathnameRef = useRef(pathname);

  const user = session?.user as
    | {
        name?: string | null;
        email?: string | null;
        image?: string | null;
        role?: string | null;
        sellerStatus?: string | null;
      }
    | undefined;
  const signedIn = Boolean(user);
  const isSeller = user?.role === "seller";
  const isAdmin = user?.role === "admin";

  const refreshUnread = useCallback(async () => {
    if (!signedIn) {
      setUnread(0);
      return;
    }
    try {
      const data = await apiFetch<{ unreadCount: number }>("/notifications/unread-count", { auth: "required" });
      setUnread(data.unreadCount || 0);
    } catch {
      // Silent: the bell is a convenience; it never affects auth state.
    }
  }, [signedIn]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refreshUnread();
      void refetch();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [pathname, refreshUnread, refetch]);

  useEffect(() => {
    const onChange = () => void refreshUnread();
    window.addEventListener("bechedaw:notifications-changed", onChange);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refreshUnread();
    }, 60000);
    return () => {
      window.removeEventListener("bechedaw:notifications-changed", onChange);
      window.clearInterval(timer);
    };
  }, [refreshUnread]);

  useEffect(() => {
    if (lastPathnameRef.current === pathname) return;
    lastPathnameRef.current = pathname;
    const timer = window.setTimeout(() => {
      setMenuOpen(false);
      setUserMenuOpen(false);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  useEffect(() => {
    if (!userMenuOpen) return;
    const menuItems = () =>
      Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') || []);
    menuItems()[0]?.focus();

    const onDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setUserMenuOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setUserMenuOpen(false);
        userMenuTriggerRef.current?.focus();
        return;
      }
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
      const items = menuItems();
      if (!items.length) return;
      event.preventDefault();
      const currentIndex = items.indexOf(document.activeElement as HTMLElement);
      if (event.key === "Home") items[0].focus();
      else if (event.key === "End") items.at(-1)?.focus();
      else if (event.key === "ArrowDown") items[(currentIndex + 1) % items.length].focus();
      else items[(currentIndex <= 0 ? items.length : currentIndex) - 1].focus();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [userMenuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      mobileMenuTriggerRef.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = search.trim();
    setMenuOpen(false);
    router.push(q ? `/listings?q=${encodeURIComponent(q)}` : "/listings");
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await authClient.signOut();
    } catch {
      // Even if the network call fails, clear local token cache and go home.
    }
    clearAuthTokenCache();
    window.dispatchEvent(new Event("bechedaw:auth-changed"));
    setSigningOut(false);
    setUserMenuOpen(false);
    setUnread(0);
    router.push("/");
    router.refresh();
  }

  const home = dashboardFor(user?.role, user?.sellerStatus);
  const initials = (user?.name || user?.email || "U").trim().slice(0, 1).toUpperCase();
  const ordersLabel = user?.role === "seller" || user?.role === "admin" ? "My Purchases" : "My Orders";

  const searchForm = (id: string, className: string) => (
    <form onSubmit={submitSearch} role="search" aria-label="Search products" className={className}>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" aria-hidden />
        <label htmlFor={id} className="sr-only">
          Search products
        </label>
        <input
          id={id}
          name="q"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search products…"
          maxLength={100}
          className="h-9 w-full rounded-lg border border-stone-200 bg-white pr-3 pl-9 text-sm text-stone-800 placeholder:text-stone-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none"
        />
      </div>
    </form>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-stone-200/70 bg-cream/90 backdrop-blur-md">
      <div className="container-page flex h-16 items-center justify-between gap-3">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Bechedaw.com home">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-700 text-white shadow-sm">
            <Store className="h-5 w-5" aria-hidden />
          </span>
          <span className="font-display text-[1.35rem] leading-none font-semibold tracking-tight text-brand-900">
            Bechedaw<span className="text-brand-700">.com</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Main navigation">
          {PUBLIC_LINKS.map((link) => {
            const active = link.href === "/" ? pathname === "/" : pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-lg px-2.5 py-2 text-sm font-medium whitespace-nowrap transition ${
                  active ? "bg-brand-50 text-brand-800" : "text-stone-700 hover:bg-stone-100 hover:text-stone-900"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden min-w-0 flex-1 justify-end lg:flex lg:max-w-[200px] xl:max-w-[260px]">
          {searchForm("navbar-search", "w-full")}
        </div>

        <div className="hidden items-center gap-2 lg:flex">
          {!signedIn && !isPending ? (
            <>
              <Link href="/login" className={buttonClasses("ghost", "sm")}>
                Log in
              </Link>
              <Link href="/register" className={buttonClasses("primary", "sm")}>
                Register
              </Link>
              <Link href="/become-seller" className={buttonClasses("outline", "sm", "hidden xl:inline-flex")}>
                Sell on Bechedaw
              </Link>
            </>
          ) : null}

          {signedIn && user ? (
            <>
              {!isSeller ? (
                <Link
                  href="/become-seller"
                  className={buttonClasses("outline", "sm", "hidden xl:inline-flex")}
                  title="Apply to become a seller"
                >
                  <PlusCircle className="h-4 w-4" aria-hidden /> Sell
                </Link>
              ) : null}
              <Link
                href="/dashboard/notifications"
                className="relative inline-flex h-11 w-11 items-center justify-center rounded-lg text-stone-700 transition hover:bg-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
              >
                <Bell className="h-5 w-5" aria-hidden />
                {unread > 0 ? (
                  <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-500 px-1 text-[10px] font-bold text-white">
                    {unread > 99 ? "99+" : unread}
                  </span>
                ) : null}
              </Link>
              <div className="relative" ref={menuRef}>
                <button
                  ref={userMenuTriggerRef}
                  type="button"
                  onClick={() => setUserMenuOpen((open) => !open)}
                  className="flex min-h-11 items-center gap-2 rounded-xl px-2 py-1.5 text-sm transition hover:bg-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                  aria-haspopup="menu"
                  aria-expanded={userMenuOpen}
                  aria-label="Account menu"
                >
                  <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-brand-100 text-sm font-bold text-brand-800">
                    {user.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={user.image} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      initials
                    )}
                  </span>
                  <span className="hidden max-w-24 truncate font-medium text-stone-800 xl:inline">
                    {user.name || "Account"}
                  </span>
                  <ChevronDown className="h-4 w-4 text-stone-500" aria-hidden />
                </button>
                <AnimatePresence>
                  {userMenuOpen ? (
                  <motion.div
                    key="account-menu"
                    role="menu"
                    initial={{ opacity: 0, y: -8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.98 }}
                    transition={{ duration: 0.16, ease: "easeOut" }}
                    className="absolute right-0 mt-2 w-64 origin-top-right overflow-hidden rounded-xl border border-stone-200 bg-white py-1.5 shadow-[var(--shadow-pop)]"
                  >
                    <div className="border-b border-stone-100 px-4 py-2.5">
                      <p className="truncate text-sm font-semibold text-stone-900">{user.name}</p>
                      <p className="truncate text-xs text-stone-500">{user.email}</p>
                      {user.role ? (
                        <p className="mt-1 text-[11px] font-semibold tracking-wide text-brand-700 uppercase">
                          {user.role === "seller"
                            ? user.sellerStatus === "approved"
                              ? "Approved seller"
                              : `Seller · ${user.sellerStatus || "pending"}`
                            : user.role}
                        </p>
                      ) : null}
                    </div>
                    <MenuLink href={home} icon={<LayoutDashboard className="h-4 w-4" aria-hidden />}>
                      {dashboardLabel(user.role)}
                    </MenuLink>
                    {isSeller ? (
                      <MenuLink href="/dashboard/seller/listings" icon={<Tags className="h-4 w-4" aria-hidden />}>
                        My Listings
                      </MenuLink>
                    ) : null}
                    {isAdmin ? (
                      <MenuLink href="/dashboard/admin/listings" icon={<ShieldCheck className="h-4 w-4" aria-hidden />}>
                        Moderate Listings
                      </MenuLink>
                    ) : null}
                    <MenuLink href="/dashboard/user/orders" icon={<Package className="h-4 w-4" aria-hidden />}>
                      {ordersLabel}
                    </MenuLink>
                    <MenuLink href="/dashboard/user/wishlist" icon={<Heart className="h-4 w-4" aria-hidden />}>
                      Wishlist
                    </MenuLink>
                    <MenuLink href="/dashboard/notifications" icon={<Bell className="h-4 w-4" aria-hidden />}>
                      Notifications{unread > 0 ? ` (${unread})` : ""}
                    </MenuLink>
                    <MenuLink href="/dashboard/user/profile" icon={<UserRound className="h-4 w-4" aria-hidden />}>
                      Profile Settings
                    </MenuLink>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSignOut}
                      disabled={signingOut}
                      className="flex w-full items-center gap-2.5 border-t border-stone-100 px-4 py-2.5 text-left text-sm text-rose-700 transition hover:bg-rose-50 disabled:opacity-60"
                    >
                      <LogOut className="h-4 w-4" aria-hidden /> {signingOut ? "Signing out…" : "Logout"}
                    </button>
                  </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            </>
          ) : null}
        </div>

        <button
          ref={mobileMenuTriggerRef}
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-stone-700 transition hover:bg-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 lg:hidden"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-controls="mobile-navigation"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X className="h-6 w-6" aria-hidden /> : <Menu className="h-6 w-6" aria-hidden />}
        </button>
      </div>

      <AnimatePresence>
        {menuOpen ? (
        <motion.div
          key="mobile-menu"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          id="mobile-navigation"
          className="overflow-hidden border-t border-stone-200 bg-cream lg:hidden"
        >
          <div className="container-page flex max-h-[calc(100vh-4rem)] flex-col gap-1 overflow-y-auto py-3">
            {searchForm("navbar-search-mobile", "mb-2")}
            {PUBLIC_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-stone-800 transition hover:bg-stone-100"
              >
                {link.label}
              </Link>
            ))}
            <div className="my-2 h-px bg-stone-200" />
            {signedIn && user ? (
              <>
                <div className="px-3 pb-2">
                  <p className="text-sm font-semibold text-stone-900">{user.name}</p>
                  <p className="text-xs text-stone-500">{user.email}</p>
                </div>
                <Link href={home} className="rounded-lg px-3 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-100">
                  {dashboardLabel(user.role)}
                </Link>
                {isSeller ? (
                  <Link href="/dashboard/seller/listings" className="rounded-lg px-3 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-100">
                    My Listings
                  </Link>
                ) : null}
                {isAdmin ? (
                  <Link href="/dashboard/admin/listings" className="rounded-lg px-3 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-100">
                    Moderate Listings
                  </Link>
                ) : null}
                <Link href="/dashboard/user/orders" className="rounded-lg px-3 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-100">
                  {ordersLabel}
                </Link>
                <Link href="/dashboard/user/wishlist" className="rounded-lg px-3 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-100">
                  Wishlist
                </Link>
                <Link href="/dashboard/notifications" className="rounded-lg px-3 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-100">
                  Notifications{unread > 0 ? ` (${unread})` : ""}
                </Link>
                <Link href="/dashboard/user/profile" className="rounded-lg px-3 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-100">
                  Profile Settings
                </Link>
                {!isSeller ? (
                  <Link href="/become-seller" className="rounded-lg px-3 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-100">
                    Sell on Bechedaw
                  </Link>
                ) : null}
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-rose-700 hover:bg-rose-50"
                >
                  {signingOut ? "Signing out…" : "Logout"}
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2 px-1 pt-1">
                <Link href="/login" className={buttonClasses("outline", "md")}>
                  Login
                </Link>
                <Link href="/register" className={buttonClasses("primary", "md")}>
                  Register
                </Link>
                <Link href="/become-seller" className={buttonClasses("secondary", "md", "col-span-2")}>
                  Sell on Bechedaw
                </Link>
              </div>
            )}
          </div>
        </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}

function MenuLink({ href, icon, children }: { href: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      role="menuitem"
      className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-stone-700 transition hover:bg-stone-50 hover:text-stone-900"
      onClick={() => {
        if (typeof document !== "undefined") (document.activeElement as HTMLElement | null)?.blur();
      }}
    >
      {icon}
      {children}
    </Link>
  );
}
