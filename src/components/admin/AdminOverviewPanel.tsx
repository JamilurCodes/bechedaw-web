"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Clock,
  Layers,
  Package,
  RefreshCw,
  ShieldCheck,
  Tags,
  Users,
  Wallet,
} from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api";
import { formatDate, formatMinor } from "@/lib/format";
import type { AdminOverview } from "@/lib/types";
import { BarChart, DualBarChart } from "../charts";
import { DashboardHeader } from "../DashboardShell";
import StatCard from "../StatCard";
import { buttonClasses, Button, CardLoader, ErrorAlert, StatusBadge } from "../ui";

export default function AdminOverviewPanel() {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await apiFetch<AdminOverview>("/dashboard/admin", { auth: "required" });
      setData(result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load the admin dashboard. Please try again.");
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
        eyebrow="Admin"
        title="Marketplace overview"
        description="Live platform health: users, sellers, listings, orders and revenue, aggregated on the server."
        action={
          <Button variant="outline" size="sm" onClick={() => void load()} loading={loading}>
            <RefreshCw className="h-4 w-4" aria-hidden /> Refresh
          </Button>
        }
      />

      {error ? <ErrorAlert message={error} /> : null}

      {loading && !data ? (
        <div className="card p-6">
          <CardLoader rows={6} />
        </div>
      ) : data ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total users"
              value={data.users.total}
              hint={`${data.users.user} buyers · ${data.users.seller} sellers · ${data.users.admin} admins`}
              icon={<Users className="h-5 w-5" aria-hidden />}
            />
            <StatCard
              label="Total revenue"
              value={formatMinor(data.revenue.totalMinor, data.currency)}
              hint={`${data.revenue.paidOrders} paid order${data.revenue.paidOrders === 1 ? "" : "s"}`}
              icon={<Wallet className="h-5 w-5" aria-hidden />}
              tone="emerald"
            />
            <StatCard
              label="Listings"
              value={data.listings.total}
              hint={`${data.listings.approved} approved · ${data.listings.pending} pending · ${data.listings.sold} sold`}
              icon={<Tags className="h-5 w-5" aria-hidden />}
              tone="sky"
            />
            <StatCard
              label="Orders"
              value={data.orders.total}
              hint={`${data.orders.delivered} delivered · ${data.orders.cancelled} cancelled · ${data.orders.refunded} refunded`}
              icon={<Package className="h-5 w-5" aria-hidden />}
              tone="amber"
            />
          </div>

          {(data.applications.pending > 0 || data.listings.pending > 0) && (
            <div className="grid gap-4 sm:grid-cols-2">
              {data.applications.pending > 0 ? (
                <div className="flex items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4">
                  <div className="flex items-start gap-3">
                    <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden />
                    <div>
                      <p className="text-sm font-semibold text-amber-950">
                        {data.applications.pending} seller application{data.applications.pending === 1 ? "" : "s"} waiting
                      </p>
                      <p className="mt-0.5 text-xs text-amber-900/80">Review business details and private documents.</p>
                    </div>
                  </div>
                  <Link href="/dashboard/admin/sellers" className={buttonClasses("primary", "sm", "shrink-0")}>
                    Review
                  </Link>
                </div>
              ) : null}
              {data.listings.pending > 0 ? (
                <div className="flex items-center justify-between gap-4 rounded-2xl border border-sky-200 bg-sky-50 px-5 py-4">
                  <div className="flex items-start gap-3">
                    <Layers className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" aria-hidden />
                    <div>
                      <p className="text-sm font-semibold text-sky-950">
                        {data.listings.pending} listing{data.listings.pending === 1 ? "" : "s"} awaiting moderation
                      </p>
                      <p className="mt-0.5 text-xs text-sky-900/80">Approve, reject with a note, or feature great finds.</p>
                    </div>
                  </div>
                  <Link href="/dashboard/admin/listings?status=pending" className={buttonClasses("primary", "sm", "shrink-0")}>
                    Moderate
                  </Link>
                </div>
              ) : null}
            </div>
          )}

          <div className="grid gap-5 lg:grid-cols-2">
            <BarChart
              title="Monthly revenue"
              subtitle="Paid orders · last 6 months"
              rows={data.charts.monthlyRevenue}
              money
              currency={data.currency}
            />
            <BarChart title="Monthly orders" subtitle="Orders placed · last 6 months" rows={data.charts.monthlyOrders} />
            <BarChart title="New listings" subtitle="Created · last 6 months" rows={data.charts.monthlyListings} />
            <DualBarChart
              title="Seller application decisions"
              subtitle="Approved vs rejected · last 6 months"
              rows={data.charts.sellerApprovalTrends.map((row) => ({
                label: row.label,
                approved: row.approved,
                rejected: row.rejected,
              }))}
              series={[
                { key: "approved", label: "Approved", className: "bg-brand-600" },
                { key: "rejected", label: "Rejected", className: "bg-rose-400" },
              ]}
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr] xl:items-start">
            <section className="card overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-stone-100 px-5 py-4">
                <h2 className="font-display text-lg font-semibold text-stone-900">Recent orders</h2>
                <Link href="/dashboard/admin/orders" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
                  All orders <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
              {data.recentOrders.length === 0 ? (
                <p className="px-5 py-10 text-center text-sm text-stone-600">No orders have been placed yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[620px] text-left text-sm">
                    <thead className="border-b border-stone-100 bg-cream/70 text-xs tracking-wide text-stone-500 uppercase">
                      <tr>
                        <th scope="col" className="px-5 py-2.5 font-semibold">Order</th>
                        <th scope="col" className="px-3 py-2.5 font-semibold">Item</th>
                        <th scope="col" className="px-3 py-2.5 font-semibold">Buyer</th>
                        <th scope="col" className="px-3 py-2.5 text-right font-semibold">Amount</th>
                        <th scope="col" className="px-5 py-2.5 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {data.recentOrders.map((order) => (
                        <tr key={order.id} className="transition hover:bg-cream/50">
                          <td className="px-5 py-3">
                            <Link
                              href={`/dashboard/admin/orders/${order.id}`}
                              className="font-mono text-xs font-semibold text-brand-800 hover:underline"
                            >
                              {order.orderNumber}
                            </Link>
                            <p className="mt-0.5 text-xs text-stone-500">{formatDate(order.createdAt)}</p>
                          </td>
                          <td className="max-w-52 px-3 py-3">
                            <p className="line-clamp-1 font-medium text-stone-900">{order.listing?.title || "Item"}</p>
                          </td>
                          <td className="max-w-36 truncate px-3 py-3 text-stone-700">{order.buyer?.name || "—"}</td>
                          <td className="px-3 py-3 text-right font-semibold whitespace-nowrap text-stone-900">
                            {formatMinor(order.amountMinor, order.currency)}
                          </td>
                          <td className="px-5 py-3">
                            <StatusBadge status={order.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <div className="space-y-5">
              <section className="card overflow-hidden">
                <div className="border-b border-stone-100 px-5 py-4">
                  <h2 className="font-display text-lg font-semibold text-stone-900">Popular categories</h2>
                  <p className="mt-0.5 text-xs text-stone-500">By non-removed listings across the platform.</p>
                </div>
                {data.charts.popularCategories.length === 0 ? (
                  <p className="px-5 py-8 text-center text-sm text-stone-600">No categories with listings yet.</p>
                ) : (
                  <ul className="divide-y divide-stone-100">
                    {data.charts.popularCategories.map((category, index) => (
                      <li key={category.categoryId} className="flex items-center gap-3 px-5 py-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                          {index + 1}
                        </span>
                        <Link
                          href={category.slug ? `/categories/${category.slug}` : "/dashboard/admin/listings"}
                          className="min-w-0 flex-1 truncate text-sm font-semibold text-stone-900 hover:text-brand-700"
                        >
                          {category.name}
                        </Link>
                        <span className="text-sm font-semibold text-stone-600">{category.count}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="card p-5">
                <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-stone-900">
                  <BadgeCheck className="h-5 w-5 text-brand-700" aria-hidden /> Seller accounts
                </h2>
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  {[
                    ["Approved", data.sellers.approved, "text-emerald-700"],
                    ["Pending", data.sellers.pending, "text-amber-700"],
                    ["Rejected", data.sellers.rejected, "text-rose-700"],
                    ["Total sellers", data.sellers.total, "text-stone-900"],
                  ].map(([label, value, tone]) => (
                    <div key={String(label)} className="rounded-xl bg-cream p-3">
                      <dt className="text-xs text-stone-500">{label}</dt>
                      <dd className={`mt-0.5 font-display text-xl font-semibold ${tone}`}>{value}</dd>
                    </div>
                  ))}
                </dl>
                <Link href="/dashboard/admin/sellers" className={buttonClasses("outline", "sm", "mt-4 w-full")}>
                  <ShieldCheck className="h-4 w-4" aria-hidden /> Manage sellers
                </Link>
              </section>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
