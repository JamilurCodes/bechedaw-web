"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  MapPin,
  MessageSquareQuote,
  Package,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Star,
  Truck,
  UserRound,
  XCircle,
} from "lucide-react";
import { ApiError, apiDownload, apiFetch } from "@/lib/api";
import { formatDate, formatDateTime, formatMinor, statusLabel } from "@/lib/format";
import type { Order } from "@/lib/types";
import Modal from "./Modal";
import SafeImage from "./SafeImage";
import { Button, ErrorAlert, PageLoader, StatusBadge } from "./ui";
import { useToast } from "./toast";

export type OrderDetailMode = "buyer" | "seller" | "admin";

function timelineDot(status: string) {
  if (status === "paid" || status === "confirmed") return "bg-emerald-500";
  if (status === "shipped") return "bg-sky-500";
  if (status === "delivered") return "bg-brand-600";
  if (status === "cancelled" || status === "refunded" || status === "failed") return "bg-rose-500";
  return "bg-amber-500";
}

function timelineLabel(status: string) {
  if (status === "paid") return "Payment confirmed";
  if (status === "pending") return "Order placed — awaiting payment";
  return statusLabel(status);
}

export default function OrderDetailView({
  orderId,
  mode,
  backHref,
  backLabel,
}: {
  orderId: string;
  mode: OrderDetailMode;
  backHref: string;
  backLabel: string;
}) {
  const toast = useToast();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [confirmCancel, setConfirmCancel] = useState(false);
  const [refundOpen, setRefundOpen] = useState(false);
  const [refundReason, setRefundReason] = useState("");
  const [refundError, setRefundError] = useState<string | null>(null);

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewBusy, setReviewBusy] = useState(false);
  const [receiptBusy, setReceiptBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await apiFetch<{ order: Order }>(`/orders/${orderId}`, { auth: "required" });
      setOrder(data.order);
    } catch (error) {
      setLoadError(error instanceof ApiError ? error.message : "Could not load this order. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function runAction(
    key: "ship" | "deliver" | "cancel",
    path: string,
    successMessage: string,
    title: string,
  ) {
    setActionBusy(key);
    setActionError(null);
    try {
      const data = await apiFetch<{ order: Order }>(path, { method: "POST", auth: "required", body: {} });
      setOrder(data.order);
      toast.success(successMessage, title);
      setConfirmCancel(false);
    } catch (error) {
      const message = error instanceof ApiError ? error.message : "That action could not be completed. Please try again.";
      setActionError(message);
      toast.error(message);
      // Refresh so the UI reflects any state change that happened elsewhere.
      try {
        const fresh = await apiFetch<{ order: Order }>(`/orders/${orderId}`, { auth: "required" });
        setOrder(fresh.order);
      } catch {
        /* keep the last known order */
      }
    } finally {
      setActionBusy(null);
    }
  }

  async function submitRefund(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const reason = refundReason.trim();
    if (reason.length < 3) {
      setRefundError("Please provide a short reason (at least 3 characters).");
      return;
    }
    setActionBusy("refund");
    setRefundError(null);
    setActionError(null);
    try {
      const data = await apiFetch<{ order: Order }>(`/admin/orders/${orderId}/refund`, {
        method: "POST",
        auth: "required",
        body: { reason },
      });
      setOrder(data.order);
      toast.success("The payment was refunded through Stripe and the order is marked refunded.", "Refund issued");
      setRefundOpen(false);
      setRefundReason("");
    } catch (error) {
      setRefundError(error instanceof ApiError ? error.message : "The refund could not be completed. Please try again.");
    } finally {
      setActionBusy(null);
    }
  }

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setReviewError(null);
    if (rating < 1 || rating > 5) {
      setReviewError("Please choose a star rating from 1 to 5.");
      return;
    }
    if (comment.trim().length < 3) {
      setReviewError("Please write a few words about your purchase (at least 3 characters).");
      return;
    }
    setReviewBusy(true);
    try {
      await apiFetch("/reviews", {
        method: "POST",
        auth: "required",
        body: { orderId, rating, comment: comment.trim() },
      });
      toast.success("Thanks! Your review is now visible on the listing.", "Review published");
      setComment("");
      setRating(0);
      await load();
    } catch (error) {
      setReviewError(error instanceof ApiError ? error.message : "Could not submit your review. Please try again.");
    } finally {
      setReviewBusy(false);
    }
  }

  async function downloadReceipt() {
    if (!order) return;
    setReceiptBusy(true);
    setActionError(null);
    try {
      await apiDownload(`/payments/receipt/${order.id}`, `bechedaw-receipt-${order.orderNumber}.pdf`);
    } catch (error) {
      const message = error instanceof ApiError ? error.message : "Could not download the receipt. Please try again.";
      setActionError(message);
      toast.error(message);
    } finally {
      setReceiptBusy(false);
    }
  }

  if (loading && !order) {
    return <PageLoader label="Loading order…" />;
  }

  if (!order) {
    return (
      <div className="card p-6">
        <ErrorAlert message={loadError || "Order not found."} />
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => void load()}>
            <RefreshCw className="h-4 w-4" aria-hidden /> Try again
          </Button>
          <Link href={backHref} className="inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-medium text-stone-700 hover:bg-stone-100">
            <ArrowLeft className="h-4 w-4" aria-hidden /> {backLabel}
          </Link>
        </div>
      </div>
    );
  }

  const actions = order.actions || {};
  const paid = order.paymentStatus === "paid";
  const buyerView = mode === "buyer";
  const sellerView = mode === "seller";
  const adminView = mode === "admin";
  const timeline = [...(order.timeline || [])].sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={backHref} className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-brand-700">
          <ArrowLeft className="h-4 w-4" aria-hidden /> {backLabel}
        </Link>
        <Button variant="ghost" size="sm" onClick={() => void load()} loading={loading}>
          <RefreshCw className="h-4 w-4" aria-hidden /> Refresh
        </Button>
      </div>

      <div className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-brand-700 uppercase">Order</p>
            <h1 className="mt-1 font-mono text-xl font-bold text-stone-900 sm:text-2xl">{order.orderNumber}</h1>
            <p className="mt-1 text-sm text-stone-500">Placed {formatDateTime(order.createdAt)}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-stone-500">Payment</span>
            <StatusBadge status={order.paymentStatus} />
            <span className="ml-2 text-xs text-stone-500">Order</span>
            <StatusBadge status={order.status} />
          </div>
        </div>
        {order.refundReason && order.paymentStatus === "refunded" ? (
          <p className="mt-4 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm text-violet-900">
            <strong>Refund reason:</strong> {order.refundReason}
          </p>
        ) : null}
        {order.status === "cancelled" ? (
          <p className="mt-4 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-700">
            This order was cancelled before payment. No money changed hands.
          </p>
        ) : null}
      </div>

      {actionError ? <ErrorAlert message={actionError} /> : null}

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr] lg:items-start">
        <div className="space-y-5">
          {/* Item */}
          <section className="card p-5 sm:p-6">
            <h2 className="font-display text-xl font-semibold text-stone-900">Item</h2>
            <div className="mt-4 flex flex-col gap-4 sm:flex-row">
              <div className="h-32 w-full shrink-0 overflow-hidden rounded-xl bg-stone-100 sm:w-40">
                <SafeImage src={order.listing?.image} alt={order.listing?.title || "Purchased item"} className="h-full w-full object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display text-xl leading-snug font-semibold text-stone-900">
                  {order.listing?.title || "Item"}
                </p>
                <p className="mt-1 text-sm text-stone-500">
                  Condition: <span className="capitalize">{order.listing?.condition || "—"}</span>
                </p>
                <dl className="mt-4 space-y-1.5 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-stone-600">Item price</dt>
                    <dd className="font-medium text-stone-900">{formatMinor(order.listing?.priceMinor ?? order.amountMinor, order.currency)}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-stone-600">Quantity</dt>
                    <dd className="font-medium text-stone-900">1</dd>
                  </div>
                  <div className="flex justify-between gap-4 border-t border-stone-100 pt-2">
                    <dt className="font-semibold text-stone-900">Total</dt>
                    <dd className="font-sans text-xl font-bold text-brand-900">{formatMinor(order.amountMinor, order.currency)}</dd>
                  </div>
                </dl>
              </div>
            </div>
            <dl className="mt-5 grid gap-3 border-t border-stone-100 pt-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs text-stone-500">Payment status</dt>
                <dd className="mt-0.5"><StatusBadge status={order.paymentStatus} /></dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">Paid at</dt>
                <dd className="mt-0.5 font-medium text-stone-800">{order.paidAt ? formatDateTime(order.paidAt) : "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">Currency</dt>
                <dd className="mt-0.5 font-medium text-stone-800">{order.currency}</dd>
              </div>
            </dl>
          </section>

          {/* Shipping address */}
          {order.shippingAddress ? (
            <section className="card p-5 sm:p-6">
              <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-stone-900">
                <MapPin className="h-5 w-5 text-brand-700" aria-hidden /> Shipping address
              </h2>
              <address className="mt-3 text-sm leading-relaxed text-stone-700 not-italic">
                <p className="font-semibold text-stone-900">{order.shippingAddress.fullName}</p>
                <p>{order.shippingAddress.phone}</p>
                <p>
                  {order.shippingAddress.address}
                  {order.shippingAddress.area ? `, ${order.shippingAddress.area}` : ""}
                </p>
                <p>
                  {order.shippingAddress.city}
                  {order.shippingAddress.postalCode ? ` ${order.shippingAddress.postalCode}` : ""}
                </p>
                {order.shippingAddress.notes ? (
                  <p className="mt-2 rounded-lg bg-cream px-3 py-2 text-xs text-stone-600">
                    <strong>Delivery notes:</strong> {order.shippingAddress.notes}
                  </p>
                ) : null}
              </address>
            </section>
          ) : null}

          {/* Timeline */}
          <section className="card p-5 sm:p-6">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-stone-900">
              <Clock className="h-5 w-5 text-brand-700" aria-hidden /> Order timeline
            </h2>
            {timeline.length === 0 ? (
              <p className="mt-3 text-sm text-stone-500">No timeline events recorded yet.</p>
            ) : (
              <ol className="relative mt-5 space-y-5 border-l-2 border-stone-100 pl-6">
                {timeline.map((event, index) => (
                  <li key={`${event.status}-${event.at}-${index}`} className="relative">
                    <span className={`absolute top-1 -left-[31px] h-3.5 w-3.5 rounded-full ring-4 ring-white ${timelineDot(event.status)}`} />
                    <p className="text-sm font-semibold text-stone-900">{timelineLabel(event.status)}</p>
                    <p className="mt-0.5 text-xs text-stone-500">
                      {formatDateTime(event.at)}
                      {event.by ? ` · by ${event.by}` : ""}
                    </p>
                    {event.note ? <p className="mt-1 text-sm text-stone-600">{event.note}</p> : null}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <aside className="space-y-5">
          {/* Actions */}
          {actions.canShip || actions.canDeliver || actions.canCancel || actions.canRefund || actions.canDownloadReceipt ? (
            <section className="card p-5 sm:p-6">
              <h2 className="font-display text-xl font-semibold text-stone-900">Next steps</h2>
              <div className="mt-4 space-y-3">
                {actions.canShip ? (
                  <>
                    <p className="text-sm text-stone-600">
                      Payment is confirmed. Pack the item securely and ship it to the buyer, then mark it as shipped so
                      they know it&apos;s on the way.
                    </p>
                    <Button
                      className="w-full"
                      loading={actionBusy === "ship"}
                      disabled={actionBusy !== null}
                      onClick={() => void runAction("ship", `/orders/${order.id}/ship`, "The buyer will see the order as shipped.", "Marked as shipped")}
                    >
                      <Truck className="h-4 w-4" aria-hidden /> Mark as shipped
                    </Button>
                  </>
                ) : null}

                {actions.canDeliver ? (
                  <>
                    <p className="text-sm text-stone-600">
                      The seller marked this order as shipped. Once you&apos;ve received and inspected the item, confirm
                      delivery to unlock your review.
                    </p>
                    <Button
                      className="w-full"
                      loading={actionBusy === "deliver"}
                      disabled={actionBusy !== null}
                      onClick={() =>
                        void runAction("deliver", `/orders/${order.id}/deliver`, "Delivery confirmed. You can now leave a review.", "Order delivered")
                      }
                    >
                      <Package className="h-4 w-4" aria-hidden /> Confirm delivery
                    </Button>
                  </>
                ) : null}

                {actions.canCancel ? (
                  <>
                    <p className="text-sm text-stone-600">
                      This order is still awaiting payment. Cancelling releases the item for other buyers and closes the
                      pending checkout.
                    </p>
                    <Button
                      variant="outline"
                      className="w-full text-rose-700 hover:border-rose-200 hover:bg-rose-50"
                      loading={actionBusy === "cancel"}
                      disabled={actionBusy !== null}
                      onClick={() => setConfirmCancel(true)}
                    >
                      <XCircle className="h-4 w-4" aria-hidden /> Cancel order
                    </Button>
                  </>
                ) : null}

                {actions.canRefund ? (
                  <>
                    <p className="text-sm text-stone-600">
                      Refunds are processed in full through Stripe and cannot be undone. The buyer and seller are both
                      notified.
                    </p>
                    <Button
                      variant="danger"
                      className="w-full"
                      disabled={actionBusy !== null}
                      onClick={() => {
                        setRefundError(null);
                        setRefundOpen(true);
                      }}
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden /> Issue refund
                    </Button>
                  </>
                ) : null}

                {actions.canDownloadReceipt ? (
                  <Button variant="outline" className="w-full" loading={receiptBusy} onClick={() => void downloadReceipt()}>
                    <Download className="h-4 w-4" aria-hidden /> Download PDF receipt
                  </Button>
                ) : null}
              </div>
              {!actions.canShip && !actions.canDeliver && !actions.canCancel && !actions.canRefund && !actions.canDownloadReceipt ? (
                <p className="text-sm text-stone-600">There are no actions available for you on this order right now.</p>
              ) : null}
            </section>
          ) : null}

          {/* Review */}
          {buyerView && order.status === "delivered" && paid ? (
            <section className="card p-5 sm:p-6">
              <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-stone-900">
                <MessageSquareQuote className="h-5 w-5 text-brand-700" aria-hidden /> Your review
              </h2>
              {order.reviewed ? (
                <div className="mt-3">
                  <div className="flex items-center gap-1" aria-label={`Rated ${order.review?.rating || 0} out of 5`}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-5 w-5 ${i < (order.review?.rating || 0) ? "fill-accent-400 text-accent-400" : "text-stone-300"}`}
                        aria-hidden
                      />
                    ))}
                  </div>
                  <p className="mt-2 text-sm text-stone-600">
                    Thanks for reviewing this order. Reviews can&apos;t be edited — contact support if something is wrong.
                  </p>
                  <Link href="/dashboard/user/reviews" className="mt-2 inline-block text-sm font-semibold text-brand-700 hover:underline">
                    View my reviews
                  </Link>
                </div>
              ) : actions.canReview ? (
                <form onSubmit={submitReview} className="mt-4" noValidate>
                  <p className="text-sm text-stone-600">
                    How was your purchase from <strong>{order.seller?.name || "the seller"}</strong>? Your review appears
                    on the listing and helps other buyers.
                  </p>
                  {reviewError ? (
                    <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900">
                      {reviewError}
                    </p>
                  ) : null}
                  <fieldset className="mt-4">
                    <legend className="field-label">Rating</legend>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((value) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() => setRating(value)}
                          aria-label={`${value} star${value === 1 ? "" : "s"}`}
                          aria-pressed={rating >= value}
                          className="rounded-lg p-1 transition hover:bg-accent-50"
                        >
                          <Star
                            className={`h-7 w-7 ${rating >= value ? "fill-accent-400 text-accent-400" : "text-stone-300"}`}
                            aria-hidden
                          />
                        </button>
                      ))}
                      <span className="ml-2 text-sm text-stone-600">{rating > 0 ? `${rating}/5` : "Select a rating"}</span>
                    </div>
                  </fieldset>
                  <div className="mt-4">
                    <label htmlFor="review-comment" className="field-label">
                      Your review
                    </label>
                    <textarea
                      id="review-comment"
                      value={comment}
                      onChange={(event) => setComment(event.target.value)}
                      rows={4}
                      maxLength={1000}
                      required
                      placeholder="Was the item as described? How was the seller's communication and shipping?"
                      className="field-input"
                    />
                    <p className="mt-1 text-xs text-stone-500">{comment.trim().length}/1000 · at least 3 characters</p>
                  </div>
                  <Button type="submit" className="mt-4 w-full" loading={reviewBusy}>
                    Publish review
                  </Button>
                </form>
              ) : (
                <p className="mt-2 text-sm text-stone-600">This order has already been reviewed.</p>
              )}
            </section>
          ) : null}

          {/* Parties */}
          <section className="card p-5 sm:p-6">
            <h2 className="font-display text-xl font-semibold text-stone-900">
              {sellerView ? "Buyer" : "Parties"}
            </h2>
            <div className="mt-3 space-y-4 text-sm">
              {(buyerView || adminView) && (
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                    <UserRound className="h-4 w-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs text-stone-500">Buyer</p>
                    <p className="font-semibold text-stone-900">{order.buyer?.name || "—"}</p>
                    {order.buyer?.email ? <p className="truncate text-xs text-stone-500">{order.buyer.email}</p> : null}
                  </div>
                </div>
              )}
              {(sellerView || adminView || buyerView) && (
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-50 text-accent-700">
                    <Truck className="h-4 w-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs text-stone-500">Seller</p>
                    <p className="font-semibold text-stone-900">{order.seller?.name || "—"}</p>
                    {order.seller?.businessName ? <p className="text-xs text-stone-500">{order.seller.businessName}</p> : null}
                    {order.seller?.email ? <p className="truncate text-xs text-stone-500">{order.seller.email}</p> : null}
                  </div>
                </div>
              )}
            </div>
            {buyerView ? (
              <p className="mt-4 rounded-xl bg-cream px-3.5 py-2.5 text-xs leading-relaxed text-stone-600">
                <ShieldAlert className="mr-1 inline h-3.5 w-3.5 text-brand-700" aria-hidden />
                Keep communication and payments inside Bechedaw. Never send money directly to a seller.
              </p>
            ) : null}
          </section>

          {/* Key dates */}
          <section className="card p-5 text-sm sm:p-6">
            <h2 className="font-display text-lg font-semibold text-stone-900">Key dates</h2>
            <dl className="mt-3 space-y-2">
              {[
                ["Placed", order.createdAt],
                ["Paid", order.paidAt],
                ["Shipped", order.shippedAt],
                ["Delivered", order.deliveredAt],
                ["Cancelled", order.cancelledAt],
                ["Refunded", order.refundedAt],
              ]
                .filter(([, value]) => Boolean(value))
                .map(([label, value]) => (
                  <div key={String(label)} className="flex justify-between gap-3">
                    <dt className="text-stone-500">{label}</dt>
                    <dd className="text-right font-medium text-stone-800">{formatDate(value as string)}</dd>
                  </div>
                ))}
            </dl>
            {actions.canDownloadReceipt ? (
              <p className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                Paid order — a PDF receipt is available for the buyer and administrators.
              </p>
            ) : null}
          </section>
        </aside>
      </div>

      <Modal
        open={confirmCancel}
        onClose={() => (actionBusy ? undefined : setConfirmCancel(false))}
        title="Cancel this order?"
        description="This releases the item for other buyers. It only works while the order is still awaiting payment."
        size="sm"
        footer={
          <>
            <Button variant="ghost" disabled={actionBusy !== null} onClick={() => setConfirmCancel(false)}>
              Keep order
            </Button>
            <Button
              variant="danger"
              loading={actionBusy === "cancel"}
              onClick={() => void runAction("cancel", `/orders/${order.id}/cancel`, "The pending order was cancelled.", "Order cancelled")}
            >
              Cancel order
            </Button>
          </>
        }
      >
        <p className="text-sm text-stone-600">
          Order <span className="font-mono font-semibold">{order.orderNumber}</span> will be closed. Any open Stripe
          Checkout Session for it can no longer be used to complete this order.
        </p>
      </Modal>

      <Modal
        open={refundOpen}
        onClose={() => (actionBusy === "refund" ? undefined : setRefundOpen(false))}
        title="Issue a full refund"
        description={`Refund ${formatMinor(order.amountMinor, order.currency)} to the buyer through Stripe?`}
        size="sm"
        footer={
          <>
            <Button variant="ghost" disabled={actionBusy === "refund"} onClick={() => setRefundOpen(false)}>
              Keep payment
            </Button>
            <Button variant="danger" type="submit" form="refund-form" loading={actionBusy === "refund"}>
              Refund {formatMinor(order.amountMinor, order.currency)}
            </Button>
          </>
        }
      >
        <form id="refund-form" onSubmit={submitRefund} noValidate>
          <p className="text-sm text-stone-600">
            This refunds the full payment for order <span className="font-mono font-semibold">{order.orderNumber}</span>.
            The action is recorded in the audit log and cannot be undone from Bechedaw.
          </p>
          {refundError ? (
            <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900">
              {refundError}
            </p>
          ) : null}
          <div className="mt-4">
            <label htmlFor="refund-reason" className="field-label">
              Reason for refund <span className="text-rose-600">*</span>
            </label>
            <textarea
              id="refund-reason"
              value={refundReason}
              onChange={(event) => setRefundReason(event.target.value)}
              rows={3}
              maxLength={300}
              required
              placeholder="e.g. Item was damaged in transit — buyer and seller agreed to refund."
              className="field-input"
            />
            <p className="mt-1 text-xs text-stone-500">{refundReason.trim().length}/300 · shared with buyer and seller</p>
          </div>
        </form>
      </Modal>
    </div>
  );
}
