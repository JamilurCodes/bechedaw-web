"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ClipboardList,
  Heart,
  Package,
  RefreshCw,
  ShoppingBag,
  Star,
  Wallet,
} from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api";
import { formatDate, formatMinor } from "@/lib/format";
import type { BuyerOverview } from "@/lib/types";
import { DashboardHeader } from "./DashboardShell";
import StatCard from "./StatCard";
import { buttonClasses, Button, CardLoader, ErrorAlert, StatusBadge } from "./ui";

export default function BuyerOverviewPanel({ becomeSellerHref }: { becomeSellerHref?: string }) {
  const [data, setData] = useState<BuyerOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await apiFetch<BuyerOverview>("/dashboard/buyer", { auth: "required" });
      setData(result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load your dashboard. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  return (
    <div>
      <DashboardHeader
        eyebrow="My dashboard"
        title="Welcome back"
        description="Track your orders, wishlist and reviews — and see what needs your attention."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => void load()} loading={loading}>
              <RefreshCw className="h-4 w-4" aria-hidden /> Refresh
            </Button>
            <Link href="/listings" className={buttonClasses("primary", "sm")}>
              <ShoppingBag className="h-4 w-4" aria-hidden /> Browse listings
            </Link>
          </div>
        }
      />

      {error ? <ErrorAlert message={error} /> : null}

      {loading && !data ? (
        <div className="card p-6">
          <CardLoader rows={4} />
        </div>
      ) : data ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total orders"
              value={data.orders.total}
              hint={`${data.orders.delivered} delivered · ${data.orders.pending} awaiting payment`}
              icon={<Package className="h-5 w-5" aria-hidden />}
            />
            <StatCard
              label="Total spent"
              value={formatMinor(data.spending.totalMinor, data.currency)}
              hint={`${data.spending.paidOrders} paid order${data.spending.paidOrders === 1 ? "" : "s"}`}
              icon={<Wallet className="h-5 w-5" aria-hidden />}
              tone="emerald"
            />
            <StatCard
              label="Active orders"
              value={data.orders.confirmed + data.orders.shipped}
              hint={`${data.orders.confirmed} confirmed · ${data.orders.shipped} shipped`}
              icon={<ClipboardList className="h-5 w-5" aria-hidden />}
              tone="amber"
            />
            <StatCard
              label="Wishlist"
              value={data.wishlistCount}
              hint="Items you're watching"
              icon={<Heart className="h-5 w-5" aria-hidden />}
              tone="rose"
            />
          </div>

          {becomeSellerHref ? (
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-800 to-brand-950 px-5 py-5 text-white sm:px-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-display text-xl font-semibold">Have things you no longer need?</p>
                  <p className="mt-1 text-sm text-brand-50/80">
                    Apply for a seller account to list items. Approval usually takes 1–2 business days.
                  </p>
                </div>
                <Link href={becomeSellerHref} className={buttonClasses("accent", "md", "shrink-0")}>
                  Become a seller <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
            </div>
          ) : null}

          <div className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr] xl:items-start">
            <section className="card overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-stone-100 px-5 py-4">
                <h2 className="font-display text-lg font-semibold text-stone-900">Recent orders</h2>
                <Link href="/dashboard/user/orders" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
                  All orders <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
              {data.recentOrders.length === 0 ? (
                <div className="px-5 py-10 text-center">
                  <p className="text-sm text-stone-600">You haven&apos;t placed any orders yet.</p>
                  <Link href="/listings" className={buttonClasses("primary", "sm", "mt-4")}>
                    Find something you love
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-stone-100">
                  {data.recentOrders.map((order) => (
                    <li key={order.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/dashboard/user/orders/${order.id}`}
                          className="line-clamp-1 text-sm font-semibold text-stone-900 hover:text-brand-700"
                        >
                          {order.listing?.title || "Item"}
                        </Link>
                        <p className="mt-0.5 text-xs text-stone-500">
                          <span className="font-mono">{order.orderNumber}</span> · {formatDate(order.createdAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={order.status} />
                        <span className="w-24 text-right text-sm font-semibold text-stone-900">
                          {formatMinor(order.amountMinor, order.currency)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-stone-100 px-5 py-4">
                <h2 className="font-display text-lg font-semibold text-stone-900">Recent reviews</h2>
                <Link href="/dashboard/user/reviews" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
                  My reviews <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
              {data.recentReviews.length === 0 ? (
                <div className="px-5 py-10 text-center">
                  <p className="text-sm text-stone-600">
                    Reviews you write after a delivered order will appear here.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-stone-100">
                  {data.recentReviews.map((review) => (
                    <li key={review.id} className="px-5 py-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="line-clamp-1 text-sm font-semibold text-stone-900">
                          {review.listingTitle || "Purchase"}
                        </p>
                        <span className="flex shrink-0 items-center gap-0.5 text-xs font-semibold text-amber-700">
                          {review.rating}
                          <Star className="h-3.5 w-3.5 fill-accent-400 text-accent-400" aria-hidden />
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-stone-600">{review.comment}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      ) : null}
    </div>
  );
}
