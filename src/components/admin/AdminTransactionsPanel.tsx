"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CreditCard, RefreshCw, Search } from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api";
import { formatDate, formatMinor } from "@/lib/format";
import type { PageMeta, Transaction } from "@/lib/types";
import { Button, EmptyState, ErrorAlert, Input, StatusBadge } from "../ui";

const EMPTY_META: PageMeta = { page: 1, pageSize: 15, total: 0, totalPages: 0, hasPrev: false, hasNext: false };

type TransactionsResponse = {
  items: Transaction[];
  counts: { pending: number; paid: number; failed: number; refunded: number };
  totals: { settledMinor: number; currency: string };
  meta: PageMeta;
};

const STATUS_TABS: Array<{ value: string; label: string; key: keyof TransactionsResponse["counts"] }> = [
  { value: "", label: "All", key: "paid" },
  { value: "paid", label: "Paid", key: "paid" },
  { value: "pending", label: "Pending", key: "pending" },
  { value: "failed", label: "Failed", key: "failed" },
  { value: "refunded", label: "Refunded", key: "refunded" },
];

export default function AdminTransactionsPanel() {
  const [items, setItems] = useState<Transaction[]>([]);
  const [counts, setCounts] = useState({ pending: 0, paid: 0, failed: 0, refunded: 0 });
  const [totals, setTotals] = useState({ settledMinor: 0, currency: "BDT" });
  const [meta, setMeta] = useState<PageMeta>(EMPTY_META);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [appliedQ, setAppliedQ] = useState("");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAppliedQ((current) => {
        const next = q.trim();
        if (next !== current) setPage(1);
        return next;
      });
    }, 450);
    return () => window.clearTimeout(timer);
  }, [q]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<TransactionsResponse>("/admin/transactions", {
        auth: "required",
        query: { status: status || undefined, q: appliedQ || undefined, page, limit: 15 },
      });
      setItems(Array.isArray(data.items) ? data.items : []);
      setCounts(data.counts || { pending: 0, paid: 0, failed: 0, refunded: 0 });
      setTotals(data.totals || { settledMinor: 0, currency: "BDT" });
      setMeta(data.meta || EMPTY_META);
    } catch (err) {
      setItems([]);
      setError(err instanceof ApiError ? err.message : "Could not load transactions. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [appliedQ, page, status]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load, reloadKey]);

  const allCount = counts.pending + counts.paid + counts.failed + counts.refunded;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-4">
          <p className="text-xs font-semibold tracking-wide text-stone-500 uppercase">Settled revenue</p>
          <p className="mt-1 font-display text-2xl font-semibold text-stone-900">
            {formatMinor(totals.settledMinor, totals.currency)}
          </p>
          <p className="mt-0.5 text-xs text-stone-500">Paid and refunded payments combined</p>
        </div>
        {(
          [
            ["Paid", counts.paid, "text-emerald-700"],
            ["Pending", counts.pending, "text-amber-700"],
            ["Failed", counts.failed, "text-stone-700"],
            ["Refunded", counts.refunded, "text-rose-700"],
          ] as Array<[string, number, string]>
        ).map(([label, value, tone]) => (
          <div key={label} className="card p-4">
            <p className="text-xs font-semibold tracking-wide text-stone-500 uppercase">{label}</p>
            <p className={`mt-1 font-display text-2xl font-semibold ${tone}`}>{value}</p>
            <p className="mt-0.5 text-xs text-stone-500">payment attempt{value === 1 ? "" : "s"}</p>
          </div>
        ))}
      </div>

      <div className="card flex flex-wrap items-end justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_TABS.map((tab) => {
            const count = tab.value === "" ? allCount : counts[tab.key];
            const active = status === tab.value;
            return (
              <button
                key={tab.value || "all"}
                type="button"
                onClick={() => {
                  setStatus(tab.value);
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  active ? "bg-brand-700 text-white" : "text-stone-700 hover:bg-stone-100"
                }`}
              >
                {tab.label}
                <span
                  className={`rounded-full px-1.5 text-xs font-bold ${
                    active ? "bg-white/20 text-white" : "bg-stone-100 text-stone-600"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div className="w-60">
            <label htmlFor="transactions-q" className="sr-only">
              Search transactions
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" aria-hidden />
              <Input
                id="transactions-q"
                value={q}
                onChange={(event) => setQ(event.target.value)}
                placeholder="Order number, session or charge ID"
                className="pl-9"
                maxLength={100}
              />
            </div>
          </div>
          <Button variant="ghost" size="md" onClick={() => setReloadKey((key) => key + 1)} loading={loading}>
            <RefreshCw className="h-4 w-4" aria-hidden /> Refresh
          </Button>
        </div>
      </div>

      <ErrorAlert message={error} />

      <div className="card overflow-hidden">
        {loading && items.length === 0 ? (
          <div className="space-y-3 p-5" aria-hidden>
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="h-14 animate-pulse rounded-xl bg-stone-100" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<CreditCard className="h-6 w-6" aria-hidden />}
              title="No transactions found"
              description="Payment attempts appear here as soon as a buyer starts checkout with Stripe."
              className="border-0 bg-transparent"
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className={`w-full min-w-[920px] text-left text-sm ${loading ? "opacity-60" : ""}`}>
              <thead className="border-b border-stone-100 bg-cream/70 text-xs tracking-wide text-stone-500 uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Transaction</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Order</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Item</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Amount</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Dates</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {items.map((tx) => (
                  <tr key={tx.id} className="transition hover:bg-cream/50">
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs break-all text-stone-800">{tx.transactionId || tx.checkoutSessionId || tx.id}</p>
                      <p className="mt-0.5 text-xs text-stone-500 capitalize">{tx.method.replace(/_/g, " ")}</p>
                    </td>
                    <td className="px-4 py-3">
                      {tx.orderId ? (
                        <Link
                          href={`/dashboard/admin/orders/${tx.orderId}`}
                          className="font-mono text-xs font-semibold text-brand-800 hover:underline"
                        >
                          {tx.orderNumber || tx.orderId}
                        </Link>
                      ) : (
                        <span className="text-xs text-stone-400">—</span>
                      )}
                    </td>
                    <td className="max-w-56 px-4 py-3">
                      <p className="line-clamp-1 text-stone-800">{tx.listingTitle || "—"}</p>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold whitespace-nowrap text-stone-900">
                      {formatMinor(tx.amountMinor, tx.currency)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={tx.status} />
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap text-stone-600">
                      <p>Created {formatDate(tx.createdAt)}</p>
                      {tx.paidAt ? <p className="text-emerald-700">Paid {formatDate(tx.paidAt)}</p> : null}
                      {tx.refundedAt ? <p className="text-rose-700">Refunded {formatDate(tx.refundedAt)}</p> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {meta.totalPages > 1 ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-stone-600">
            Page <span className="font-semibold text-stone-900">{meta.page}</span> of {meta.totalPages} ·{" "}
            {meta.total.toLocaleString("en-US")} payments
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={!meta.hasPrev || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
              Previous
            </Button>
            <Button variant="outline" size="sm" disabled={!meta.hasNext || loading} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
