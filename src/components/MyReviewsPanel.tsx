"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MessageSquareQuote, Star } from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { Review } from "@/lib/types";
import { buttonClasses, CardLoader, EmptyState, ErrorAlert } from "./ui";

export default function MyReviewsPanel() {
  const router = useRouter();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ reviews: Review[] }>("/reviews/my", { auth: "required" });
      setReviews(Array.isArray(data.reviews) ? data.reviews : []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load your reviews. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  if (loading) {
    return (
      <div className="card p-6">
        <CardLoader rows={3} />
      </div>
    );
  }

  if (!error && reviews.length === 0) {
    return (
      <EmptyState
        icon={<MessageSquareQuote className="h-6 w-6" aria-hidden />}
        title="You haven't written any reviews yet"
        description="Once an order is delivered, open it from My Orders to leave a review and help other buyers."
        action={
          <button type="button" className={buttonClasses("primary", "md")} onClick={() => router.push("/dashboard/user/orders")}>
            Go to my orders
          </button>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <ErrorAlert message={error} />
      <div className="space-y-4">
        {reviews.map((review) => (
          <article key={review.id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-stone-900">
                  {review.listingTitle || "Purchased item"}
                </h2>
                <p className="mt-0.5 text-xs text-stone-500">
                  {review.orderNumber ? <span className="font-mono">{review.orderNumber}</span> : null}
                  {review.orderNumber ? " · " : ""}
                  Reviewed {formatDate(review.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-1" aria-label={`Rated ${review.rating} out of 5`}>
                {Array.from({ length: 5 }).map((_, index) => (
                  <Star
                    key={index}
                    className={`h-4 w-4 ${index < review.rating ? "fill-accent-400 text-accent-400" : "text-stone-300"}`}
                    aria-hidden
                  />
                ))}
                <span className="ml-1 text-xs font-semibold text-stone-600">{review.rating}/5</span>
              </div>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-stone-700">{review.comment}</p>
            <div className="mt-4 flex flex-wrap gap-4 border-t border-stone-100 pt-3 text-sm">
              <a
                href={`/listings/${review.listingId}`}
                className="font-semibold text-brand-700 hover:underline"
              >
                View listing
              </a>
              <a
                href={`/dashboard/user/orders/${review.orderId}`}
                className="font-semibold text-brand-700 hover:underline"
              >
                View order
              </a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
