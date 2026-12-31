"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Eye,
  Package,
  PlusCircle,
  RefreshCw,
  Tags,
  Truck,
  Wallet,
} from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api";
import { formatDate, formatMinor } from "@/lib/format";
import type { SellerOverview } from "@/lib/types";
import { BarChart } from "./charts";
import { DashboardHeader } from "./DashboardShell";
import StatCard from "./StatCard";
import { buttonClasses, Button, CardLoader, ErrorAlert, StatusBadge } from "./ui";

export default function SellerOverviewPanel() {
  const [data, setData] = useState<SellerOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await apiFetch<SellerOverview>("/dashboard/seller", { auth: "required" });
      setData(result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load your seller dashboard. Please try again.");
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
        eyebrow="Seller dashboard"
        title="Your shop at a glance"
        description="Live figures for your listings, orders and revenue — aggregated on the server from your real sales."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => void load()} loading={loading}>
              <RefreshCw className="h-4 w-4" aria-hidden /> Refresh
            </Button>
            <Link href="/dashboard/seller/listings/create" className={buttonClasses("primary", "sm")}>
              <PlusCircle className="h-4 w-4" aria-hidden /> New listing
            </Link>
          </div>
        }
      />

      {error ? <ErrorAlert message={error} /> : null}

      {loading && !data ? (
        <div className="card p-6">
          <CardLoader rows={5} />
        </div>
      ) : data ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total revenue"
              value={formatMinor(data.revenue.totalMinor, data.currency)}
              hint={`${data.revenue.paidOrders} paid order${data.revenue.paidOrders === 1 ? "" : "s"}`}
              icon={<Wallet className="h-5 w-5" aria-hidden />}
              tone="emerald"
            />
            <StatCard
              label="Active listings"
              value={data.listings.active}
              hint={`${data.listings.pending} pending · ${data.listings.rejected} rejected · ${data.listings.sold} sold`}
              icon={<Tags className="h-5 w-5" aria-hidden />}
            />
            <StatCard
              label="Pending shipments"
              value={data.pendingShipments}
              hint="Paid orders waiting for you to ship"
              icon={<Truck className="h-5 w-5" aria-hidden />}
              tone={data.pendingShipments > 0 ? "amber" : "stone"}
            />
            <StatCard
              label="Total views"
              value={data.listings.totalViews.toLocaleString("en-US")}
              hint={`Across ${data.listings.total} listing${data.listings.total === 1 ? "" : "s"}`}
              icon={<Eye className="h-5 w-5" aria-hidden />}
              tone="sky"
            />
          </div>

          {data.pendingShipments > 0 ? (
            <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between">
              <p>
                <strong>
                  {data.pendingShipments} paid order{data.pendingShipments === 1 ? "" : "s"}
                </strong>{" "}
                {data.pendingShipments === 1 ? "is" : "are"} waiting to be shipped. Buyers are notified as soon as you mark
                them as shipped.
              </p>
              <Link href="/dashboard/seller/sales" className={buttonClasses("primary", "sm", "shrink-0")}>
                View sales <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          ) : null}

          <div className="grid gap-5 lg:grid-cols-2">
            <BarChart
              title="Monthly revenue"
              subtitle="Paid orders · last 6 months"
              rows={data.charts.monthlyRevenue}
              money
              currency={data.currency}
            />
            <BarChart
              title="Monthly sales"
              subtitle="Paid orders · last 6 months"
              rows={data.charts.monthlySales}
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr] xl:items-start">
            <section className="card overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-stone-100 px-5 py-4">
                <h2 className="font-display text-lg font-semibold text-stone-900">Recent orders</h2>
                <Link href="/dashboard/seller/sales" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
                  All sales <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
              {data.recentOrders.length === 0 ? (
                <div className="px-5 py-10 text-center">
                  <Package className="mx-auto h-8 w-8 text-stone-300" aria-hidden />
                  <p className="mt-2 text-sm text-stone-600">No sales yet. Approved listings will appear in search for buyers.</p>
                </div>
              ) : (
                <ul className="divide-y divide-stone-100">
                  {data.recentOrders.map((order) => (
                    <li key={order.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/dashboard/seller/sales/${order.id}`}
                          className="line-clamp-1 text-sm font-semibold text-stone-900 hover:text-brand-700"
                        >
                          {order.listing?.title || "Item"}
                        </Link>
                        <p className="mt-0.5 text-xs text-stone-500">
                          <span className="font-mono">{order.orderNumber}</span> · {order.buyer?.name || "Buyer"} ·{" "}
                          {formatDate(order.createdAt)}
                        </p>
                      </div>
                      <StatusBadge status={order.status} />
                      <span className="w-24 text-right text-sm font-semibold text-stone-900">
                        {formatMinor(order.amountMinor, order.currency)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card overflow-hidden">
              <div className="border-b border-stone-100 px-5 py-4">
                <h2 className="font-display text-lg font-semibold text-stone-900">Top selling listings</h2>
              </div>
              {data.charts.topListings.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-stone-600">Top performers will appear after your first paid orders.</p>
              ) : (
                <ol className="divide-y divide-stone-100">
                  {data.charts.topListings.map((item, index) => (
                    <li key={item.listingId} className="flex items-center gap-3 px-5 py-3.5">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/listings/${item.listingId}`}
                          className="line-clamp-1 text-sm font-semibold text-stone-900 hover:text-brand-700"
                        >
                          {item.title}
                        </Link>
                        <p className="text-xs text-stone-500">
                          {item.sales} sale{item.sales === 1 ? "" : "s"}
                        </p>
                      </div>
                      <span className="text-sm font-semibold whitespace-nowrap text-stone-900">
                        {formatMinor(item.revenueMinor, data.currency)}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        </div>
      ) : null}
    </div>
  );
}
