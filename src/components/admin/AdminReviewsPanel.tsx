"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { MessageSquareText, RefreshCw, Search, Star, Trash2 } from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { PageMeta, Review } from "@/lib/types";
import Modal from "../Modal";
import { Button, EmptyState, ErrorAlert, Input, Select } from "../ui";
import { useToast } from "../toast";

const EMPTY_META: PageMeta = { page: 1, pageSize: 15, total: 0, totalPages: 0, hasPrev: false, hasNext: false };

function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, index) => (
        <Star
          key={index}
          className={`h-3.5 w-3.5 ${index < rating ? "fill-accent-400 text-accent-500" : "text-stone-300"}`}
          aria-hidden
        />
      ))}
    </span>
  );
}

export default function AdminReviewsPanel() {
  const toast = useToast();
  const [items, setItems] = useState<Review[]>([]);
  const [meta, setMeta] = useState<PageMeta>(EMPTY_META);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [rating, setRating] = useState("");
  const [q, setQ] = useState("");
  const [appliedQ, setAppliedQ] = useState("");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [deleting, setDeleting] = useState<Review | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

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
      const data = await apiFetch<{ items: Review[]; meta: PageMeta }>("/admin/reviews", {
        auth: "required",
        query: { rating: rating || undefined, q: appliedQ || undefined, page, limit: 15 },
      });
      setItems(Array.isArray(data.items) ? data.items : []);
      setMeta(data.meta || EMPTY_META);
    } catch (err) {
      setItems([]);
      setError(err instanceof ApiError ? err.message : "Could not load reviews. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [appliedQ, page, rating]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load, reloadKey]);

  async function confirmDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    setDeleteError(null);
    try {
      await apiFetch(`/admin/reviews/${deleting.id}`, { method: "DELETE", auth: "required" });
      toast.success("The review was removed and listing ratings were recalculated.", "Review deleted");
      setDeleting(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      setDeleteError(err instanceof ApiError ? err.message : "Could not delete this review. Please try again.");
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-end justify-between gap-3 p-4">
        <div className="grid flex-1 gap-3 sm:grid-cols-[1fr_180px]">
          <div>
            <label htmlFor="admin-reviews-q" className="field-label">
              Search review text
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" aria-hidden />
              <Input
                id="admin-reviews-q"
                value={q}
                onChange={(event) => setQ(event.target.value)}
                placeholder="Search comments"
                className="pl-9"
                maxLength={100}
              />
            </div>
          </div>
          <div>
            <label htmlFor="admin-reviews-rating" className="field-label">
              Rating
            </label>
            <Select
              id="admin-reviews-rating"
              value={rating}
              onChange={(event) => {
                setRating(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All ratings</option>
              {[5, 4, 3, 2, 1].map((value) => (
                <option key={value} value={value}>
                  {value} star{value === 1 ? "" : "s"}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <Button variant="ghost" size="md" onClick={() => setReloadKey((key) => key + 1)} loading={loading}>
          <RefreshCw className="h-4 w-4" aria-hidden /> Refresh
        </Button>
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
          icon={<MessageSquareText className="h-6 w-6" aria-hidden />}
          title="No reviews found"
          description="Reviews written by buyers after completed orders will appear here for moderation."
        />
      ) : (
        <div className={`space-y-3 ${loading ? "opacity-60" : ""}`}>
          {items.map((review) => (
            <article key={review.id} className="card p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Stars rating={review.rating} />
                    <span className="text-xs font-semibold text-stone-500">{review.rating}/5</span>
                  </div>
                  <p className="mt-1 text-sm text-stone-600">
                    <strong className="text-stone-900">{review.reviewer?.name || "Buyer"}</strong> reviewed{" "}
                    {review.listing ? (
                      <Link href={`/listings/${review.listing.id}`} className="font-semibold text-brand-700 hover:underline">
                        {review.listing.title}
                      </Link>
                    ) : (
                      "a listing"
                    )}{" "}
                    · seller <strong className="text-stone-800">{review.seller?.name || "Seller"}</strong>
                  </p>
                  <p className="mt-0.5 text-xs text-stone-500">
                    {review.orderNumber ? (
                      <>
                        Order <span className="font-mono">{review.orderNumber}</span> ·{" "}
                      </>
                    ) : null}
                    {formatDateTime(review.createdAt)}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-rose-700 hover:bg-rose-50"
                  onClick={() => {
                    setDeleteError(null);
                    setDeleting(review);
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden /> Delete
                </Button>
              </div>
              <p className="mt-3 rounded-xl bg-cream px-4 py-3 text-sm leading-relaxed text-stone-800">{review.comment}</p>
            </article>
          ))}
        </div>
      )}

      {meta.totalPages > 1 ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-stone-600">
            Page <span className="font-semibold text-stone-900">{meta.page}</span> of {meta.totalPages} ·{" "}
            {meta.total.toLocaleString("en-US")} reviews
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
        open={Boolean(deleting)}
        onClose={() => (deleteBusy ? undefined : setDeleting(null))}
        title="Delete this review?"
        description="The review is permanently removed and the listing's rating is recalculated. This action is logged."
        size="sm"
        footer={
          <>
            <Button variant="ghost" disabled={deleteBusy} onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button variant="danger" loading={deleteBusy} onClick={() => void confirmDelete()}>
              Delete review
            </Button>
          </>
        }
      >
        {deleting ? (
          <div className="space-y-2 text-sm text-stone-600">
            <p>
              <strong className="text-stone-900">{deleting.reviewer?.name || "Buyer"}</strong> rated{" "}
              <strong className="text-stone-900">{deleting.rating}/5</strong>
            </p>
            <p className="rounded-xl bg-cream px-3.5 py-2.5 text-stone-800">{deleting.comment}</p>
          </div>
        ) : null}
        {deleteError ? (
          <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900">
            {deleteError}
          </p>
        ) : null}
      </Modal>
    </div>
  );
}
