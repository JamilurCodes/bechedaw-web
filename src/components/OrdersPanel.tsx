"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, RotateCcw, Search, ShoppingBag } from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api";
import { formatDate, formatMinor } from "@/lib/format";
import type { Order, PageMeta } from "@/lib/types";
import SafeImage from "./SafeImage";
import { Button, EmptyState, ErrorAlert, Input, Select, StatusBadge } from "./ui";

export type OrdersMode = "buyer" | "seller" | "admin";

const ORDER_STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled", "refunded"];
const PAYMENT_STATUSES = ["pending", "paid", "failed", "refunded"];
const EMPTY_META: PageMeta = { page: 1, pageSize: 10, total: 0, totalPages: 0, hasPrev: false, hasNext: false };

type OrdersResponse = { items: Order[]; meta: PageMeta };

function detailHref(mode: OrdersMode, id: string) {
  if (mode === "seller") return `/dashboard/seller/sales/${id}`;
  if (mode === "admin") return `/dashboard/admin/orders/${id}`;
  return `/dashboard/user/orders/${id}`;
}

export default function OrdersPanel({
  mode,
  emptyTitle,
  emptyDescription,
}: {
  mode: OrdersMode;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const [items, setItems] = useState<Order[]>([]);
  const [meta, setMeta] = useState<PageMeta>(EMPTY_META);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [appliedQ, setAppliedQ] = useState("");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  // Debounce the admin search box into an applied query.
  useEffect(() => {
    if (mode !== "admin") return;
    const timer = window.setTimeout(() => {
      setAppliedQ((current) => {
        const next = q.trim();
        if (next !== current) setPage(1);
        return next;
      });
    }, 450);
    return () => window.clearTimeout(timer);
  }, [q, mode]);

  const endpoint = mode === "seller" ? "/seller/sales" : mode === "admin" ? "/admin/orders" : "/orders/my";

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query: Record<string, string | number | undefined> = { page, limit: mode === "admin" ? 15 : 10 };
      if (status) query.status = status;
      if (mode === "admin") {
        if (paymentStatus) query.paymentStatus = paymentStatus;
        if (appliedQ) query.q = appliedQ;
        if (from) query.from = from;
        if (to) query.to = to;
      }
      const data = await apiFetch<OrdersResponse>(endpoint, { query, auth: "required" });
      setItems(Array.isArray(data?.items) ? data.items : []);
      setMeta(data?.meta || EMPTY_META);
    } catch (err) {
      setItems([]);
      setError(err instanceof ApiError ? err.message : "Could not load orders. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [appliedQ, endpoint, from, mode, page, paymentStatus, status, to]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load, reloadKey]);

  const hasFilters = Boolean(status || (mode === "admin" && (paymentStatus || appliedQ || from || to)));

  function resetFilters() {
    setStatus("");
    setPaymentStatus("");
    setQ("");
    setAppliedQ("");
    setFrom("");
    setTo("");
    setPage(1);
  }

  function applyAdminFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAppliedQ(q.trim());
    setPage(1);
    setReloadKey((key) => key + 1);
  }

  const partyLabel = mode === "seller" ? "Buyer" : mode === "buyer" ? "Seller" : "Buyer / Seller";

  return (
    <div className="space-y-4">
      <div className="card p-4">
        {mode === "admin" ? (
          <form onSubmit={applyAdminFilters} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6 lg:items-end">
            <div className="lg:col-span-2">
              <label htmlFor="orders-q" className="field-label">
                Search
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" aria-hidden />
                <Input
                  id="orders-q"
                  value={q}
                  onChange={(event) => setQ(event.target.value)}
                  placeholder="Order #, user or item"
                  className="pl-9"
                  maxLength={100}
                />
              </div>
            </div>
            <div>
              <label htmlFor="orders-status" className="field-label">
                Order status
              </label>
              <Select
                id="orders-status"
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">Any status</option>
                {ORDER_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {value.charAt(0).toUpperCase() + value.slice(1)}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label htmlFor="orders-payment" className="field-label">
                Payment
              </label>
              <Select
                id="orders-payment"
                value={paymentStatus}
                onChange={(event) => {
                  setPaymentStatus(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">Any payment</option>
                {PAYMENT_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {value.charAt(0).toUpperCase() + value.slice(1)}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label htmlFor="orders-from" className="field-label">
                From
              </label>
              <Input
                id="orders-from"
                type="date"
                value={from}
                onChange={(event) => {
                  setFrom(event.target.value);
                  setPage(1);
                }}
              />
            </div>
            <div>
              <label htmlFor="orders-to" className="field-label">
                To
              </label>
              <Input
                id="orders-to"
                type="date"
                value={to}
                onChange={(event) => {
                  setTo(event.target.value);
                  setPage(1);
                }}
              />
            </div>
            <div className="flex gap-2 sm:col-span-2 lg:col-span-6">
              <Button type="submit" size="sm">
                <Search className="h-4 w-4" aria-hidden /> Apply filters
              </Button>
              {hasFilters ? (
                <Button type="button" variant="ghost" size="sm" onClick={resetFilters}>
                  <RotateCcw className="h-4 w-4" aria-hidden /> Reset
                </Button>
              ) : null}
            </div>
          </form>
        ) : (
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-full sm:w-56">
              <label htmlFor="orders-status" className="field-label">
                Order status
              </label>
              <Select
                id="orders-status"
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">All orders</option>
                {ORDER_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {value.charAt(0).toUpperCase() + value.slice(1)}
                  </option>
                ))}
              </Select>
            </div>
            {status ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setStatus("");
                  setPage(1);
                }}
              >
                <RotateCcw className="h-4 w-4" aria-hidden /> Clear
              </Button>
            ) : null}
            <p className="ml-auto text-sm text-stone-500">
              {loading ? "Loading orders…" : `${meta.total.toLocaleString("en-US")} order${meta.total === 1 ? "" : "s"}`}
            </p>
          </div>
        )}
      </div>

      <ErrorAlert message={error} />

      <div className="card overflow-hidden">
        {loading && items.length === 0 ? (
          <div className="space-y-3 p-5" aria-hidden>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-stone-100" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<ShoppingBag className="h-6 w-6" aria-hidden />}
              title={emptyTitle || (mode === "seller" ? "No sales yet" : "No orders yet")}
              description={
                emptyDescription ||
                (mode === "seller"
                  ? "When a buyer pays for one of your listings, the order will appear here so you can ship it."
                  : "When you buy something on Bechedaw, your orders and their payment status will show up here.")
              }
              className="border-0 bg-transparent"
              action={
                mode !== "buyer" || emptyTitle !== "No purchases yet" ? (
                  <Link href="/listings" className="text-sm font-semibold text-brand-700 hover:underline">
                    Browse listings
                  </Link>
                ) : undefined
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-stone-100 bg-cream/70 text-xs tracking-wide text-stone-500 uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Order
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Item
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {partyLabel}
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">
                    Amount
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Payment
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Order status
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className={`divide-y divide-stone-100 ${loading ? "opacity-60" : ""}`}>
                {items.map((order) => (
                  <tr key={order.id} className="align-middle transition hover:bg-cream/50">
                    <td className="px-4 py-3.5">
                      <p className="font-mono text-xs font-semibold text-stone-900">{order.orderNumber}</p>
                      <p className="mt-0.5 text-xs text-stone-500">{formatDate(order.createdAt)}</p>
                    </td>
                    <td className="max-w-64 px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-stone-100">
                          <SafeImage src={order.listing?.image} alt="" className="h-full w-full object-cover" />
                        </div>
                        <p className="line-clamp-2 font-medium text-stone-900">{order.listing?.title || "Item"}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      {mode === "admin" ? (
                        <>
                          <p className="text-xs text-stone-700">
                            <span className="text-stone-400">Buyer:</span> {order.buyer?.name || "—"}
                          </p>
                          <p className="mt-0.5 text-xs text-stone-700">
                            <span className="text-stone-400">Seller:</span> {order.seller?.name || "—"}
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="font-medium text-stone-800">
                            {(mode === "seller" ? order.buyer?.name : order.seller?.name) || "—"}
                          </p>
                          <p className="mt-0.5 max-w-44 truncate text-xs text-stone-500">
                            {(mode === "seller" ? order.buyer?.email : order.seller?.businessName) || ""}
                          </p>
                        </>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold whitespace-nowrap text-stone-900">
                      {formatMinor(order.amountMinor, order.currency)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={order.paymentStatus} />
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        href={detailHref(mode, order.id)}
                        className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline"
                      >
                        View <ArrowRight className="h-4 w-4" aria-hidden />
                      </Link>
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
            Page <span className="font-semibold text-stone-900">{meta.page}</span> of {meta.totalPages}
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
