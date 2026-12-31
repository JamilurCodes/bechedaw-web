"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Archive, ExternalLink, Eye, Pencil, PlusCircle, RefreshCw, Tags } from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api";
import { CONDITION_LABELS, formatDate, formatMoney } from "@/lib/format";
import type { Listing, PageMeta, SellerListingPage } from "@/lib/types";
import Modal from "./Modal";
import SafeImage from "./SafeImage";
import { buttonClasses, Button, EmptyState, ErrorAlert, StatusBadge } from "./ui";
import { useToast } from "./toast";

const EMPTY_META: PageMeta = { page: 1, pageSize: 24, total: 0, totalPages: 0, hasPrev: false, hasNext: false };
const TABS: Array<{ value: string; label: string }> = [
  { value: "", label: "All" },
  { value: "pending", label: "Pending review" },
  { value: "approved", label: "Live" },
  { value: "rejected", label: "Rejected" },
  { value: "sold", label: "Sold" },
];

export default function SellerListingsPanel({ justCreated = false }: { justCreated?: boolean }) {
  const toast = useToast();
  const [items, setItems] = useState<Listing[]>([]);
  const [meta, setMeta] = useState<PageMeta>(EMPTY_META);
  const [counts, setCounts] = useState<SellerListingPage["counts"]>({ pending: 0, approved: 0, rejected: 0, sold: 0 });
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [archiving, setArchiving] = useState<Listing | null>(null);
  const [archiveBusy, setArchiveBusy] = useState(false);
  const [archiveError, setArchiveError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<SellerListingPage>("/seller/listings", {
        auth: "required",
        query: { status: status || undefined, page, limit: 12 },
      });
      setItems(Array.isArray(data.items) ? data.items : []);
      setMeta(data.meta || EMPTY_META);
      setCounts(data.counts || { pending: 0, approved: 0, rejected: 0, sold: 0 });
    } catch (err) {
      setItems([]);
      setError(err instanceof ApiError ? err.message : "Could not load your listings. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load, reloadKey]);

  useEffect(() => {
    if (justCreated) {
      toast.success("Your listing was submitted and is now pending admin review.", "Listing created");
    }
    // Only on first mount after redirect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function confirmArchive() {
    if (!archiving) return;
    setArchiveBusy(true);
    setArchiveError(null);
    try {
      await apiFetch(`/seller/listings/${archiving.id}`, { method: "DELETE", auth: "required" });
      toast.success(`“${archiving.title}” was removed from the marketplace.`, "Listing archived");
      setArchiving(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      setArchiveError(err instanceof ApiError ? err.message : "Could not archive this listing. Please try again.");
    } finally {
      setArchiveBusy(false);
    }
  }

  const totalAll = counts.pending + counts.approved + counts.rejected + counts.sold;

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {TABS.map((tab) => {
            const count =
              tab.value === ""
                ? totalAll
                : counts[tab.value as keyof SellerListingPage["counts"]] || 0;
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
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => setReloadKey((key) => key + 1)} loading={loading}>
            <RefreshCw className="h-4 w-4" aria-hidden /> Refresh
          </Button>
          <Link href="/dashboard/seller/listings/create" className={buttonClasses("primary", "sm")}>
            <PlusCircle className="h-4 w-4" aria-hidden /> New listing
          </Link>
        </div>
      </div>

      <ErrorAlert message={error} />

      {loading && items.length === 0 ? (
        <div className="card space-y-3 p-5" aria-hidden>
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-20 animate-pulse rounded-xl bg-stone-100" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Tags className="h-6 w-6" aria-hidden />}
          title={status ? `No ${TABS.find((t) => t.value === status)?.label.toLowerCase()} listings` : "You haven't listed anything yet"}
          description={
            status
              ? "Try another tab to see your other listings."
              : "Create your first listing with clear photos, an honest description and a fair price. New listings go live after a quick admin review."
          }
          action={
            status ? (
              <Button variant="outline" size="sm" onClick={() => { setStatus(""); setPage(1); }}>
                Show all listings
              </Button>
            ) : (
              <Link href="/dashboard/seller/listings/create" className={buttonClasses("primary", "md")}>
                <PlusCircle className="h-4 w-4" aria-hidden /> Create your first listing
              </Link>
            )
          }
        />
      ) : (
        <div className={`space-y-3 ${loading ? "opacity-60" : ""}`}>
          {items.map((listing) => {
            const locked = listing.status === "sold" || Boolean(listing.reservation);
            return (
              <article key={listing.id} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                <div className="h-24 w-full shrink-0 overflow-hidden rounded-xl bg-stone-100 sm:h-20 sm:w-28">
                  <SafeImage src={listing.images?.[0]} alt={listing.title} className="h-full w-full object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={listing.status} />
                    {listing.isFeatured ? (
                      <span className="rounded-full bg-accent-100 px-2.5 py-0.5 text-xs font-semibold text-accent-800 ring-1 ring-accent-500/30 ring-inset">
                        Featured
                      </span>
                    ) : null}
                    {listing.reservation ? (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900 ring-1 ring-amber-500/30 ring-inset">
                        In checkout
                      </span>
                    ) : null}
                  </div>
                  <h3 className="mt-1.5 line-clamp-1 font-display text-lg leading-snug font-semibold text-stone-900">
                    {listing.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-stone-500">
                    {formatMoney(listing.price, listing.currency)} · {CONDITION_LABELS[listing.condition]} ·{" "}
                    {listing.location || "—"} · {listing.views} view{listing.views === 1 ? "" : "s"} · Updated{" "}
                    {formatDate(listing.updatedAt || listing.createdAt)}
                  </p>
                  {listing.status === "rejected" && listing.moderationNote ? (
                    <p className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs leading-relaxed text-rose-900">
                      <strong>Reviewer note:</strong> {listing.moderationNote}
                    </p>
                  ) : null}
                  {listing.status === "pending" && listing.moderationNote ? (
                    <p className="mt-2 rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs leading-relaxed text-stone-700">
                      <strong>Reviewer note:</strong> {listing.moderationNote}
                    </p>
                  ) : null}
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Link href={`/listings/${listing.id}`} className={buttonClasses("outline", "sm")}>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden /> View
                  </Link>
                  {!locked ? (
                    <>
                      <Link href={`/dashboard/seller/listings/${listing.id}/edit`} className={buttonClasses("secondary", "sm")}>
                        <Pencil className="h-3.5 w-3.5" aria-hidden /> Edit
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-rose-700 hover:bg-rose-50"
                        onClick={() => {
                          setArchiveError(null);
                          setArchiving(listing);
                        }}
                      >
                        <Archive className="h-3.5 w-3.5" aria-hidden /> Remove
                      </Button>
                    </>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs text-stone-400">
                      <Eye className="h-3.5 w-3.5" aria-hidden /> {listing.status === "sold" ? "Sold" : "Locked in checkout"}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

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

      <Modal
        open={Boolean(archiving)}
        onClose={() => (archiveBusy ? undefined : setArchiving(null))}
        title="Remove this listing?"
        description="It will be hidden from buyers and can't be restored from your dashboard."
        size="sm"
        footer={
          <>
            <Button variant="ghost" disabled={archiveBusy} onClick={() => setArchiving(null)}>
              Keep listing
            </Button>
            <Button variant="danger" loading={archiveBusy} onClick={() => void confirmArchive()}>
              Remove listing
            </Button>
          </>
        }
      >
        <p className="text-sm text-stone-600">
          <strong className="text-stone-900">{archiving?.title}</strong> will be archived. If it is currently in a buyer&apos;s
          checkout you&apos;ll need to wait until that reservation ends.
        </p>
        {archiveError ? (
          <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900">
            {archiveError}
          </p>
        ) : null}
      </Modal>
    </div>
  );
}
