"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, BellRing, CheckCheck, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { AppNotification, PageMeta } from "@/lib/types";
import { Button, CardLoader, EmptyState, ErrorAlert } from "./ui";
import { useToast } from "./toast";

const EMPTY_META: PageMeta = { page: 1, pageSize: 20, total: 0, totalPages: 0, hasPrev: false, hasNext: false };

function notifyChanged() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("bechedaw:notifications-changed"));
}

export default function NotificationsPanel() {
  const toast = useToast();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [meta, setMeta] = useState<PageMeta>(EMPTY_META);
  const [unreadCount, setUnreadCount] = useState(0);
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ notifications: AppNotification[]; unreadCount: number; meta: PageMeta }>(
        "/notifications",
        { auth: "required", query: { page, limit: 20, unread: onlyUnread ? "true" : undefined } },
      );
      setItems(Array.isArray(data.notifications) ? data.notifications : []);
      setMeta(data.meta || EMPTY_META);
      setUnreadCount(data.unreadCount || 0);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load notifications. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [onlyUnread, page]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function markRead(item: AppNotification) {
    if (item.read || busyId) return;
    setBusyId(item.id);
    try {
      await apiFetch(`/notifications/${item.id}/read`, { method: "POST", auth: "required", body: {} });
      setItems((current) =>
        current.map((entry) =>
          entry.id === item.id ? { ...entry, read: true, readAt: new Date().toISOString() } : entry,
        ),
      );
      setUnreadCount((count) => Math.max(0, count - 1));
      notifyChanged();
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Could not mark that notification as read.";
      toast.error(message);
    } finally {
      setBusyId(null);
    }
  }

  async function markAllRead() {
    if (markingAll) return;
    setMarkingAll(true);
    try {
      const result = await apiFetch<{ updated: number }>("/notifications/read-all", {
        method: "POST",
        auth: "required",
        body: {},
      });
      const now = new Date().toISOString();
      setItems((current) => current.map((entry) => ({ ...entry, read: true, readAt: entry.readAt || now })));
      setUnreadCount(0);
      notifyChanged();
      toast.success(
        result.updated > 0 ? `${result.updated} notification${result.updated === 1 ? "" : "s"} marked as read.` : "You're all caught up.",
        "Notifications",
      );
      if (onlyUnread) void load();
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Could not mark notifications as read.";
      toast.error(message);
    } finally {
      setMarkingAll(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setOnlyUnread(false);
              setPage(1);
            }}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
              !onlyUnread ? "bg-brand-700 text-white" : "text-stone-700 hover:bg-stone-100"
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => {
              setOnlyUnread(true);
              setPage(1);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
              onlyUnread ? "bg-brand-700 text-white" : "text-stone-700 hover:bg-stone-100"
            }`}
          >
            Unread
            {unreadCount > 0 ? (
              <span
                className={`rounded-full px-1.5 text-xs font-bold ${
                  onlyUnread ? "bg-white/20 text-white" : "bg-accent-100 text-accent-800"
                }`}
              >
                {unreadCount}
              </span>
            ) : null}
          </button>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => void load()} loading={loading}>
            <RefreshCw className="h-4 w-4" aria-hidden /> Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={() => void markAllRead()} loading={markingAll} disabled={unreadCount === 0}>
            <CheckCheck className="h-4 w-4" aria-hidden /> Mark all as read
          </Button>
        </div>
      </div>

      <ErrorAlert message={error} />

      {loading && items.length === 0 ? (
        <div className="card p-6">
          <CardLoader rows={5} />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" aria-hidden />}
          title={onlyUnread ? "No unread notifications" : "No notifications yet"}
          description={
            onlyUnread
              ? "You're all caught up. Switch to All to see your notification history."
              : "Order updates, seller application decisions and listing moderation results will appear here."
          }
          action={
            onlyUnread ? (
              <Button variant="outline" size="sm" onClick={() => setOnlyUnread(false)}>
                View all notifications
              </Button>
            ) : (
              <Link href="/listings" className="text-sm font-semibold text-brand-700 hover:underline">
                Browse listings
              </Link>
            )
          }
        />
      ) : (
        <ul className={`card divide-y divide-stone-100 overflow-hidden ${loading ? "opacity-60" : ""}`}>
          {items.map((item) => (
            <li key={item.id} className={`flex gap-3 px-4 py-4 sm:px-5 ${item.read ? "" : "bg-brand-50/40"}`}>
              <span
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  item.read ? "bg-stone-100 text-stone-500" : "bg-brand-100 text-brand-700"
                }`}
              >
                {item.read ? <Bell className="h-4 w-4" aria-hidden /> : <BellRing className="h-4 w-4" aria-hidden />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                  <p className={`text-sm ${item.read ? "font-medium text-stone-800" : "font-semibold text-stone-900"}`}>
                    {item.title}
                  </p>
                  <time className="text-xs whitespace-nowrap text-stone-500" dateTime={item.createdAt}>
                    {formatDateTime(item.createdAt)}
                  </time>
                </div>
                <p className="mt-1 text-sm leading-relaxed text-stone-600">{item.message}</p>
                <div className="mt-2.5 flex flex-wrap items-center gap-3">
                  {item.link ? (
                    <Link
                      href={item.link}
                      onClick={() => void markRead(item)}
                      className="text-sm font-semibold text-brand-700 hover:underline"
                    >
                      Open
                    </Link>
                  ) : null}
                  {!item.read ? (
                    <button
                      type="button"
                      onClick={() => void markRead(item)}
                      disabled={busyId === item.id}
                      className="text-xs font-semibold text-stone-600 hover:text-brand-700 hover:underline disabled:opacity-50"
                    >
                      {busyId === item.id ? "Marking…" : "Mark as read"}
                    </button>
                  ) : null}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {meta.totalPages > 1 ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-stone-600">
            Page <span className="font-semibold text-stone-900">{meta.page}</span> of {meta.totalPages}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={!meta.hasPrev || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
              <ChevronLeft className="h-4 w-4" aria-hidden /> Previous
            </Button>
            <Button variant="outline" size="sm" disabled={!meta.hasNext || loading} onClick={() => setPage((p) => p + 1)}>
              Next <ChevronRight className="h-4 w-4" aria-hidden />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
