"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Archive,
  Check,
  Clock,
  ExternalLink,
  Eye,
  RefreshCw,
  Search,
  Star,
  Tags,
  X,
} from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api";
import { CONDITION_LABELS, formatDate, formatMoney } from "@/lib/format";
import type { Category, Listing, PageMeta } from "@/lib/types";
import Modal from "../Modal";
import SafeImage from "../SafeImage";
import { buttonClasses, Button, EmptyState, ErrorAlert, Input, Select, StatusBadge } from "../ui";
import { useToast } from "../toast";

const EMPTY_META: PageMeta = { page: 1, pageSize: 12, total: 0, totalPages: 0, hasPrev: false, hasNext: false };

type PendingAction =
  | { kind: "approve" | "reject" | "pending" | "remove"; listing: Listing }
  | { kind: "feature" | "unfeature"; listing: Listing };

export default function AdminListingsPanel({
  initialStatus = "",
  initialSellerId = "",
  initialCategory = "",
}: {
  initialStatus?: string;
  initialSellerId?: string;
  initialCategory?: string;
}) {
  const toast = useToast();
  const [items, setItems] = useState<Listing[]>([]);
  const [meta, setMeta] = useState<PageMeta>(EMPTY_META);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const [appliedQ, setAppliedQ] = useState("");
  const [status, setStatus] = useState(initialStatus);
  const [category, setCategory] = useState(initialCategory);
  const [sellerId, setSellerId] = useState(initialSellerId);
  const [featured, setFeatured] = useState("");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [action, setAction] = useState<PendingAction | null>(null);
  const [note, setNote] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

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

  const loadCategories = useCallback(async () => {
    try {
      const data = await apiFetch<{ categories: Category[] }>("/admin/categories", { auth: "required" });
      setCategories(Array.isArray(data.categories) ? data.categories : []);
    } catch {
      setCategories([]);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadCategories(), 0);
    return () => window.clearTimeout(timer);
  }, [loadCategories]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ items: Listing[]; meta: PageMeta }>("/admin/listings", {
        auth: "required",
        query: {
          q: appliedQ || undefined,
          status: status || undefined,
          category: category || undefined,
          sellerId: sellerId || undefined,
          featured: featured || undefined,
          page,
          limit: 12,
          sort: "newest",
        },
      });
      setItems(Array.isArray(data.items) ? data.items : []);
      setMeta(data.meta || EMPTY_META);
    } catch (err) {
      setItems([]);
      setError(err instanceof ApiError ? err.message : "Could not load listings. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [appliedQ, category, featured, page, sellerId, status]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load, reloadKey]);

  function openAction(next: PendingAction) {
    setAction(next);
    setNote("");
    setActionError(null);
  }

  async function submitAction() {
    if (!action) return;
    const needsNote = action.kind === "reject" || action.kind === "remove" || action.kind === "pending";
    if (action.kind === "reject" && note.trim().length < 3) {
      setActionError("A short reason (at least 3 characters) is required when rejecting a listing.");
      return;
    }
    if (action.kind === "pending" || action.kind === "remove") {
      if (needsNote && note.trim().length > 300) {
        setActionError("Note must be 300 characters or fewer.");
        return;
      }
    }
    setActionBusy(true);
    setActionError(null);
    try {
      if (action.kind === "feature" || action.kind === "unfeature") {
        await apiFetch(`/admin/listings/${action.listing.id}/feature`, {
          method: "PATCH",
          auth: "required",
          body: { featured: action.kind === "feature" },
        });
        toast.success(
          action.kind === "feature"
            ? `“${action.listing.title}” is now featured on the home page.`
            : `“${action.listing.title}” is no longer featured.`,
          "Featured updated",
        );
      } else if (action.kind === "remove") {
        await apiFetch(`/admin/listings/${action.listing.id}`, {
          method: "DELETE",
          auth: "required",
          body: { note: note.trim() },
        });
        toast.success(`“${action.listing.title}” was removed from the marketplace.`, "Listing removed");
      } else {
        const map = { approve: "approved", reject: "rejected", pending: "pending" } as const;
        await apiFetch(`/admin/listings/${action.listing.id}/status`, {
          method: "PATCH",
          auth: "required",
          body: { status: map[action.kind], note: note.trim() },
        });
        toast.success(
          action.kind === "approve"
            ? `“${action.listing.title}” is live and the seller was notified.`
            : action.kind === "reject"
              ? `“${action.listing.title}” was rejected and the seller was notified.`
              : `“${action.listing.title}” was moved back to pending review.`,
          action.kind === "approve" ? "Listing approved" : action.kind === "reject" ? "Listing rejected" : "Moved to pending",
        );
      }
      setAction(null);
      setNote("");
      setReloadKey((key) => key + 1);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "That action could not be completed. Please retry.");
    } finally {
      setActionBusy(false);
    }
  }

  const hasFilters = Boolean(appliedQ || status || category || sellerId || featured);

  const modalCopy: Record<PendingAction["kind"], { title: string; description: string; confirm: string; danger: boolean }> = {
    approve: {
      title: "Approve this listing?",
      description: "It becomes visible in search, category pages and Bechedaw Assistant. The seller is notified.",
      confirm: "Approve listing",
      danger: false,
    },
    reject: {
      title: "Reject this listing?",
      description: "The seller sees your note and can fix the listing and resubmit it for review.",
      confirm: "Reject listing",
      danger: true,
    },
    pending: {
      title: "Move back to pending review?",
      description: "The listing is hidden from buyers until it is approved again.",
      confirm: "Move to pending",
      danger: false,
    },
    remove: {
      title: "Remove this listing?",
      description: "The listing is archived and hidden from everyone. Existing orders keep their snapshot.",
      confirm: "Remove listing",
      danger: true,
    },
    feature: {
      title: "Feature this listing?",
      description: "Featured listings can appear in the home page spotlight.",
      confirm: "Feature listing",
      danger: false,
    },
    unfeature: {
      title: "Remove from featured?",
      description: "The listing stays live but is no longer shown in the featured spotlight.",
      confirm: "Remove featured",
      danger: false,
    },
  };

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6 xl:items-end">
          <div className="xl:col-span-2">
            <label htmlFor="admin-listings-q" className="field-label">
              Search listings
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" aria-hidden />
              <Input
                id="admin-listings-q"
                value={q}
                onChange={(event) => setQ(event.target.value)}
                placeholder="Title, description or seller"
                className="pl-9"
                maxLength={100}
              />
            </div>
          </div>
          <div>
            <label htmlFor="admin-listings-status" className="field-label">
              Status
            </label>
            <Select
              id="admin-listings-status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
            >
              <option value="">Any status</option>
              <option value="pending">Pending review</option>
              <option value="approved">Approved (live)</option>
              <option value="rejected">Rejected</option>
              <option value="sold">Sold</option>
            </Select>
          </div>
          <div>
            <label htmlFor="admin-listings-category" className="field-label">
              Category
            </label>
            <Select
              id="admin-listings-category"
              value={category}
              onChange={(event) => {
                setCategory(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All categories</option>
              {categories.map((item) => (
                <option key={item.id} value={item.slug}>
                  {item.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label htmlFor="admin-listings-featured" className="field-label">
              Featured
            </label>
            <Select
              id="admin-listings-featured"
              value={featured}
              onChange={(event) => {
                setFeatured(event.target.value);
                setPage(1);
              }}
            >
              <option value="">Any</option>
              <option value="true">Featured only</option>
              <option value="false">Not featured</option>
            </Select>
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" size="md" onClick={() => setReloadKey((key) => key + 1)} loading={loading}>
              <RefreshCw className="h-4 w-4" aria-hidden /> Refresh
            </Button>
            {hasFilters ? (
              <Button
                variant="ghost"
                size="md"
                onClick={() => {
                  setQ("");
                  setAppliedQ("");
                  setStatus("");
                  setCategory("");
                  setSellerId("");
                  setFeatured("");
                  setPage(1);
                }}
              >
                Clear
              </Button>
            ) : null}
          </div>
        </div>
        {sellerId ? (
          <p className="mt-3 text-xs text-stone-600">
            Filtering by seller <span className="font-mono">{sellerId}</span> ·{" "}
            <button type="button" className="font-semibold text-brand-700 underline" onClick={() => { setSellerId(""); setPage(1); }}>
              show all sellers
            </button>
          </p>
        ) : null}
      </div>

      <ErrorAlert message={error} />

      {loading && items.length === 0 ? (
        <div className="card space-y-3 p-5" aria-hidden>
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-24 animate-pulse rounded-xl bg-stone-100" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Tags className="h-6 w-6" aria-hidden />}
          title="No listings match these filters"
          description="Try clearing the filters or a different search term."
        />
      ) : (
        <div className={`space-y-3 ${loading ? "opacity-60" : ""}`}>
          {items.map((listing) => (
            <article key={listing.id} className="card flex flex-col gap-4 p-4 xl:flex-row xl:items-start">
              <div className="h-28 w-full shrink-0 overflow-hidden rounded-xl bg-stone-100 sm:h-24 sm:w-32">
                <SafeImage src={listing.images?.[0]} alt={listing.title} className="h-full w-full object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={listing.status} />
                  {listing.isFeatured ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent-100 px-2 py-0.5 text-xs font-semibold text-accent-800 ring-1 ring-accent-500/30 ring-inset">
                      <Star className="h-3 w-3 fill-accent-500 text-accent-500" aria-hidden /> Featured
                    </span>
                  ) : null}
                  {listing.archived ? (
                    <span className="rounded-full bg-stone-200 px-2 py-0.5 text-xs font-semibold text-stone-700">Archived</span>
                  ) : null}
                  {listing.category ? (
                    <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs text-stone-600">{listing.category.name}</span>
                  ) : null}
                </div>
                <h3 className="mt-1.5 font-display text-lg leading-snug font-semibold text-stone-900">{listing.title}</h3>
                <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-stone-600">{listing.description}</p>
                <p className="mt-2 text-xs text-stone-500">
                  <span className="font-semibold text-stone-800">{formatMoney(listing.price, listing.currency)}</span> ·{" "}
                  {CONDITION_LABELS[listing.condition]} · {listing.location || "—"} · Seller:{" "}
                  {listing.seller?.businessName || listing.seller?.name || "—"}
                  {listing.seller?.verified ? " (verified)" : ""} · Listed {formatDate(listing.createdAt)}
                </p>
                {listing.moderationNote ? (
                  <p className="mt-2 rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs leading-relaxed text-stone-700">
                    <strong>Last moderation note:</strong> {listing.moderationNote}
                  </p>
                ) : null}
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-1.5 xl:max-w-[290px] xl:justify-end">
                <Link href={`/listings/${listing.id}`} className={buttonClasses("ghost", "sm")}>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden /> View
                </Link>
                {!listing.archived && listing.status === "pending" ? (
                  <>
                    <Button variant="primary" size="sm" onClick={() => openAction({ kind: "approve", listing })}>
                      <Check className="h-3.5 w-3.5" aria-hidden /> Approve
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-rose-700 hover:border-rose-200 hover:bg-rose-50"
                      onClick={() => openAction({ kind: "reject", listing })}
                    >
                      <X className="h-3.5 w-3.5" aria-hidden /> Reject
                    </Button>
                  </>
                ) : null}
                {!listing.archived && listing.status === "approved" ? (
                  <>
                    <Button variant="outline" size="sm" className="text-rose-700 hover:border-rose-200 hover:bg-rose-50" onClick={() => openAction({ kind: "reject", listing })}>
                      <X className="h-3.5 w-3.5" aria-hidden /> Reject
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => openAction({ kind: "pending", listing })}>
                      <Clock className="h-3.5 w-3.5" aria-hidden /> Unpublish
                    </Button>
                    {listing.isFeatured ? (
                      <Button variant="ghost" size="sm" onClick={() => openAction({ kind: "unfeature", listing })}>
                        <Star className="h-3.5 w-3.5" aria-hidden /> Unfeature
                      </Button>
                    ) : (
                      <Button variant="secondary" size="sm" onClick={() => openAction({ kind: "feature", listing })}>
                        <Star className="h-3.5 w-3.5" aria-hidden /> Feature
                      </Button>
                    )}
                  </>
                ) : null}
                {!listing.archived && listing.status === "rejected" ? (
                  <>
                    <Button variant="primary" size="sm" onClick={() => openAction({ kind: "approve", listing })}>
                      <Check className="h-3.5 w-3.5" aria-hidden /> Approve
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => openAction({ kind: "pending", listing })}>
                      <Clock className="h-3.5 w-3.5" aria-hidden /> Pending
                    </Button>
                  </>
                ) : null}
                {!listing.archived && listing.status !== "sold" ? (
                  <Button variant="ghost" size="sm" className="text-rose-700 hover:bg-rose-50" onClick={() => openAction({ kind: "remove", listing })}>
                    <Archive className="h-3.5 w-3.5" aria-hidden /> Remove
                  </Button>
                ) : null}
                <span className="inline-flex items-center gap-1 px-1 text-xs text-stone-400">
                  <Eye className="h-3.5 w-3.5" aria-hidden /> {listing.views}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}

      {meta.totalPages > 1 ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-stone-600">
            Page <span className="font-semibold text-stone-900">{meta.page}</span> of {meta.totalPages} ·{" "}
            {meta.total.toLocaleString("en-US")} listings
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
        open={Boolean(action)}
        onClose={() => (actionBusy ? undefined : setAction(null))}
        title={action ? modalCopy[action.kind].title : ""}
        description={action ? modalCopy[action.kind].description : ""}
        size="sm"
        footer={
          action ? (
            <>
              <Button variant="ghost" disabled={actionBusy} onClick={() => setAction(null)}>
                Cancel
              </Button>
              <Button variant={modalCopy[action.kind].danger ? "danger" : "primary"} loading={actionBusy} onClick={() => void submitAction()}>
                {modalCopy[action.kind].confirm}
              </Button>
            </>
          ) : null
        }
      >
        {action ? (
          <>
            <p className="text-sm text-stone-600">
              <strong className="text-stone-900">{action.listing.title}</strong> — {formatMoney(action.listing.price, action.listing.currency)}
            </p>
            {actionError ? (
              <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900">
                {actionError}
              </p>
            ) : null}
            {action.kind !== "feature" && action.kind !== "unfeature" ? (
              <div className="mt-4">
                <label htmlFor="moderation-note" className="field-label">
                  Note to seller{" "}
                  {action.kind === "reject" ? (
                    <span className="text-rose-600">*</span>
                  ) : (
                    <span className="font-normal text-stone-400">(optional)</span>
                  )}
                </label>
                <textarea
                  id="moderation-note"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  rows={3}
                  maxLength={300}
                  className="field-input"
                  placeholder={
                    action.kind === "reject"
                      ? "e.g. Photos don't match the described condition. Please upload clear photos of the actual item."
                      : "Optional note shown to the seller."
                  }
                />
                <p className="mt-1 text-xs text-stone-500">{note.trim().length}/300 · included in the seller&apos;s notification</p>
              </div>
            ) : null}
          </>
        ) : null}
      </Modal>
    </div>
  );
}
