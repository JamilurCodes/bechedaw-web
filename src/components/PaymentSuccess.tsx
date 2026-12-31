"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Clock,
  Download,
  FileWarning,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  TriangleAlert,
} from "lucide-react";
import { ApiError, apiDownload, apiFetch } from "@/lib/api";
import { formatDateTime, formatMinor } from "@/lib/format";
import type { PaymentSummary } from "@/lib/types";
import { buttonClasses, Button, Spinner } from "./ui";

const PAID_ORDER_STATES = ["confirmed", "shipped", "delivered"];

export default function PaymentSuccess({ sessionId }: { sessionId: string }) {
  const [summary, setSummary] = useState<PaymentSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [receiptBusy, setReceiptBusy] = useState(false);
  const [receiptError, setReceiptError] = useState<string | null>(null);
  const [polling, setPolling] = useState(false);
  const attempts = useRef(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const verify = useCallback(async () => {
    if (!sessionId) {
      setError("This page is missing its checkout reference, so there is nothing to verify.");
      setErrorCode("MISSING_SESSION");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    setErrorCode(null);
    try {
      const result = await apiFetch<PaymentSummary>("/payments/verify", {
        query: { session_id: sessionId },
        auth: "required",
      });
      if (!mounted.current) return;
      setSummary(result);
    } catch (err) {
      if (!mounted.current) return;
      if (err instanceof ApiError) {
        setError(err.message);
        setErrorCode(err.code);
      } else {
        setError("We couldn't verify your payment right now. Please try again.");
        setErrorCode("UNKNOWN");
      }
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void verify(), 0);
    return () => window.clearTimeout(timer);
  }, [verify]);

  // If Stripe hasn't finalized the payment yet, poll the protected status endpoint a few times.
  const orderId = summary?.orderId;
  const isPending = Boolean(summary && summary.paymentStatus === "pending" && summary.orderStatus === "pending");
  useEffect(() => {
    if (!orderId || !isPending) return;
    attempts.current = 0;
    const timer = window.setInterval(async () => {
      attempts.current += 1;
      if (attempts.current > 8) {
        window.clearInterval(timer);
        setPolling(false);
        return;
      }
      setPolling(true);
      try {
        const next = await apiFetch<PaymentSummary>(`/payments/status/${orderId}`, { auth: "required" });
        if (!mounted.current) return;
        setSummary((current) => ({ ...current, ...next }));
      } catch {
        // A transient status-sync failure never changes what the buyer sees as verified.
      } finally {
        if (mounted.current) setPolling(false);
      }
    }, 3500);
    return () => window.clearInterval(timer);
  }, [orderId, isPending]);

  async function checkStatusNow() {
    if (!orderId) return;
    setPolling(true);
    try {
      const next = await apiFetch<PaymentSummary>(`/payments/status/${orderId}`, { auth: "required" });
      setSummary((current) => (current ? { ...current, ...next } : next));
    } catch (err) {
      if (err instanceof ApiError && err.status !== 401) setError(err.message);
    } finally {
      setPolling(false);
    }
  }

  async function downloadReceipt() {
    if (!summary) return;
    setReceiptBusy(true);
    setReceiptError(null);
    try {
      await apiDownload(`/payments/receipt/${summary.orderId}`, `bechedaw-receipt-${summary.orderNumber}.pdf`);
    } catch (err) {
      setReceiptError(
        err instanceof ApiError ? err.message : "Could not download the receipt. Please try again in a moment.",
      );
    } finally {
      setReceiptBusy(false);
    }
  }

  if (loading && !summary) {
    return (
      <div className="card mx-auto max-w-xl px-6 py-12 text-center">
        <Spinner className="mx-auto h-10 w-10 text-brand-600" />
        <h1 className="mt-5 font-display text-2xl font-semibold text-stone-900">Verifying your payment with Stripe…</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-stone-600">
          We&apos;re retrieving your checkout session directly from Stripe to confirm the payment. Please keep this page
          open for a few seconds.
        </p>
      </div>
    );
  }

  if (!summary) {
    const missing = errorCode === "MISSING_SESSION" || errorCode === "SESSION_NOT_FOUND" || errorCode === "INVALID_SESSION_ID";
    return (
      <div className="card mx-auto max-w-xl px-6 py-10 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
          <TriangleAlert className="h-7 w-7" aria-hidden />
        </span>
        <h1 className="mt-4 font-display text-2xl font-semibold text-stone-900">
          {missing ? "We couldn't find that checkout session" : "We couldn't verify this payment yet"}
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-stone-600">
          {missing
            ? "The link may be incomplete, or the session belongs to a different checkout. If you completed a payment, it will appear in your orders."
            : error || "This is usually temporary. No charge decisions are made in your browser — retrying asks our server to check Stripe again."}
        </p>
        <div className="mt-3 rounded-xl bg-brand-50 px-4 py-2.5 text-xs text-brand-900">
          Your sign-in session is unaffected. You have not been signed out.
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {!missing ? (
            <Button onClick={() => void verify()} disabled={loading} loading={loading}>
              <RefreshCw className="h-4 w-4" aria-hidden /> Retry verification
            </Button>
          ) : null}
          <Link href="/dashboard/user/orders" className={buttonClasses("outline", "md")}>
            View my orders
          </Link>
          <Link href="/listings" className={buttonClasses("ghost", "md")}>
            Browse listings
          </Link>
        </div>
      </div>
    );
  }

  const paid = summary.paymentStatus === "paid" && PAID_ORDER_STATES.includes(summary.orderStatus);
  const refunded = summary.paymentStatus === "refunded" || summary.orderStatus === "refunded";
  const expiredOrCancelled = summary.orderStatus === "cancelled" || Boolean(summary.expired);

  if (paid) {
    return (
      <div className="card mx-auto max-w-2xl overflow-hidden">
        <div className="relative overflow-hidden bg-gradient-to-br from-brand-800 to-brand-950 px-6 py-10 text-center text-white sm:px-10">
          <div aria-hidden className="pointer-events-none absolute -top-16 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-accent-400/25 blur-3xl" />
          <span className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-400/20 ring-4 ring-emerald-300/20">
            <BadgeCheck className="h-9 w-9 text-emerald-300" aria-hidden />
          </span>
          <p className="relative mt-4 text-xs font-semibold tracking-[0.18em] text-accent-300 uppercase">Payment verified</p>
          <h1 className="relative mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            Thank you — your order is confirmed
          </h1>
          <p className="relative mx-auto mt-3 max-w-md text-sm leading-relaxed text-brand-50/85">
            Stripe confirmed your payment and the seller has been notified. They&apos;ll prepare your item for shipping.
          </p>
        </div>

        <div className="px-6 py-7 sm:px-10">
          <dl className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-cream p-4">
              <dt className="text-xs font-medium tracking-wide text-stone-500 uppercase">Order number</dt>
              <dd className="mt-1 font-mono text-sm font-semibold text-stone-900">{summary.orderNumber}</dd>
            </div>
            <div className="rounded-xl bg-cream p-4">
              <dt className="text-xs font-medium tracking-wide text-stone-500 uppercase">Amount paid</dt>
              <dd className="mt-1 font-sans text-xl font-bold text-brand-900">
                {formatMinor(summary.amountMinor, summary.currency)}
              </dd>
            </div>
            <div className="rounded-xl bg-cream p-4">
              <dt className="text-xs font-medium tracking-wide text-stone-500 uppercase">Payment status</dt>
              <dd className="mt-1 text-sm font-semibold text-emerald-700">Paid</dd>
            </div>
            <div className="rounded-xl bg-cream p-4">
              <dt className="text-xs font-medium tracking-wide text-stone-500 uppercase">Order status</dt>
              <dd className="mt-1 text-sm font-semibold text-stone-900 capitalize">{summary.orderStatus}</dd>
            </div>
            {summary.transactionId ? (
              <div className="rounded-xl bg-cream p-4 sm:col-span-2">
                <dt className="text-xs font-medium tracking-wide text-stone-500 uppercase">Stripe payment reference</dt>
                <dd className="mt-1 font-mono text-xs break-all text-stone-700">{summary.transactionId}</dd>
              </div>
            ) : null}
            {summary.verifiedAt ? (
              <div className="rounded-xl bg-cream p-4 sm:col-span-2">
                <dt className="text-xs font-medium tracking-wide text-stone-500 uppercase">Verified at</dt>
                <dd className="mt-1 text-sm text-stone-800">{formatDateTime(summary.verifiedAt)}</dd>
              </div>
            ) : null}
          </dl>

          {receiptError ? (
            <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">
              {receiptError}
            </p>
          ) : null}

          <div className="mt-7 flex flex-wrap gap-3">
            <Link href={`/dashboard/user/orders/${summary.orderId}`} className={buttonClasses("primary", "md")}>
              View order details
            </Link>
            {summary.receiptAvailable ? (
              <Button variant="outline" onClick={() => void downloadReceipt()} loading={receiptBusy}>
                <Download className="h-4 w-4" aria-hidden /> Download PDF receipt
              </Button>
            ) : null}
            <Link href="/listings" className={buttonClasses("ghost", "md")}>
              Continue browsing
            </Link>
          </div>
          <p className="mt-5 text-xs leading-relaxed text-stone-500">
            The seller will mark the order as shipped from their dashboard. When your item arrives, confirm delivery from
            the order page to leave a review.
          </p>
        </div>
      </div>
    );
  }

  if (refunded) {
    return (
      <div className="card mx-auto max-w-xl px-6 py-10 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
          <RotateCcw className="h-7 w-7" aria-hidden />
        </span>
        <h1 className="mt-4 font-display text-2xl font-semibold text-stone-900">This payment was refunded</h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-stone-600">
          Order {summary.orderNumber} could not be fulfilled, so the payment of{" "}
          <strong>{formatMinor(summary.amountMinor, summary.currency)}</strong> was refunded automatically through Stripe.
          Refunds usually return to your card within 5–10 business days.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href={`/dashboard/user/orders/${summary.orderId}`} className={buttonClasses("primary", "md")}>
            View order details
          </Link>
          <Link href="/listings" className={buttonClasses("outline", "md")}>
            Browse other listings
          </Link>
        </div>
      </div>
    );
  }

  if (expiredOrCancelled) {
    return (
      <div className="card mx-auto max-w-xl px-6 py-10 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
          <Clock className="h-7 w-7" aria-hidden />
        </span>
        <h1 className="mt-4 font-display text-2xl font-semibold text-stone-900">This checkout session has expired</h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-stone-600">
          Order {summary.orderNumber} was not paid in time, so it was closed and you were not charged. You can start a new
          checkout for the item if it&apos;s still available.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href={`/checkout/${summary.listingId}`} className={buttonClasses("primary", "md")}>
            Try checkout again
          </Link>
          <Link href="/dashboard/user/orders" className={buttonClasses("outline", "md")}>
            View my orders
          </Link>
        </div>
      </div>
    );
  }

  // Pending / unpaid: the webhook-free flow never marks an unpaid session as paid.
  return (
    <div className="card mx-auto max-w-xl px-6 py-10 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
        {polling ? <Spinner className="h-7 w-7" /> : <Clock className="h-7 w-7" aria-hidden />}
      </span>
      <h1 className="mt-4 font-display text-2xl font-semibold text-stone-900">
        {summary.unpaid ? "Payment hasn't been completed yet" : "Waiting for Stripe to finalize your payment"}
      </h1>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-stone-600">
        {summary.unpaid
          ? "Stripe reports this checkout session as complete but not yet paid (some payment methods take a little longer to settle). Nothing is confirmed until Stripe marks it paid — your order stays pending."
          : "Your order is still pending. If you completed payment, we'll keep checking Stripe for a moment. You can also check again below."}
      </p>
      <div className="mx-auto mt-5 max-w-sm rounded-xl bg-cream p-4 text-left text-sm">
        <div className="flex justify-between gap-3">
          <span className="text-stone-500">Order</span>
          <span className="font-mono text-xs font-semibold text-stone-900">{summary.orderNumber}</span>
        </div>
        <div className="mt-1.5 flex justify-between gap-3">
          <span className="text-stone-500">Amount</span>
          <span className="font-semibold text-stone-900">{formatMinor(summary.amountMinor, summary.currency)}</span>
        </div>
        <div className="mt-1.5 flex justify-between gap-3">
          <span className="text-stone-500">Payment status</span>
          <span className="font-semibold text-amber-700">Pending</span>
        </div>
      </div>
      {summary.stripeUnavailable ? (
        <p className="mt-4 flex items-center justify-center gap-2 text-xs text-amber-800">
          <ShieldAlert className="h-4 w-4" aria-hidden /> Stripe is temporarily unreachable — we&apos;ll never confirm a
          payment without checking with Stripe.
        </p>
      ) : null}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button variant="outline" onClick={() => void checkStatusNow()} loading={polling} disabled={polling}>
          <RefreshCw className="h-4 w-4" aria-hidden /> Check status now
        </Button>
        <Link href={`/dashboard/user/orders/${summary.orderId}`} className={buttonClasses("primary", "md")}>
          View order
        </Link>
        <Link href="/listings" className={buttonClasses("ghost", "md")}>
          Back to listings
        </Link>
      </div>
      <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-stone-500">
        <FileWarning className="h-3.5 w-3.5" aria-hidden /> Your sign-in session is unaffected. You can safely retry
        verification later.
      </p>
    </div>
  );
}
