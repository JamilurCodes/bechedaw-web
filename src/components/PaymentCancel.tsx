"use client";

import { useState } from "react";
import Link from "next/link";
import { CreditCard, ShoppingBag, XCircle } from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api";
import { buttonClasses, Button } from "./ui";

export default function PaymentCancel({ orderId, listingId }: { orderId: string; listingId: string }) {
  const [cancelling, setCancelling] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function cancelOrder() {
    if (!orderId || cancelling || cancelled) return;
    setCancelling(true);
    setMessage(null);
    try {
      await apiFetch(`/orders/${orderId}/cancel`, { method: "POST", auth: "required", body: {} });
      setCancelled(true);
    } catch (error) {
      setMessage(
        error instanceof ApiError
          ? error.status === 401
            ? "Please refresh the page and sign in again to cancel this order. You have not been charged by Bechedaw."
            : error.message
          : "Could not cancel the pending order right now. You can cancel it later from your orders page.",
      );
    } finally {
      setCancelling(false);
    }
  }

  return (
    <div className="card mx-auto max-w-xl px-6 py-10 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-stone-100 text-stone-700">
        <XCircle className="h-7 w-7" aria-hidden />
      </span>
      <h1 className="mt-4 font-display text-2xl font-semibold text-stone-900">Checkout cancelled</h1>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-stone-600">
        You left Stripe Checkout before paying, so <strong>you haven&apos;t been charged</strong>. Your order is still
        pending and the item stays reserved for a short while — you can pick up where you left off.
      </p>

      {cancelled ? (
        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          The pending order was cancelled and the reservation was released. You can start a fresh checkout any time.
        </div>
      ) : null}
      {message ? (
        <div role="alert" className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {message}
        </div>
      ) : null}

      <div className="mt-7 flex flex-wrap justify-center gap-3">
        {listingId ? (
          <Link href={`/checkout/${listingId}`} className={buttonClasses("primary", "md")}>
            <CreditCard className="h-4 w-4" aria-hidden /> Resume checkout
          </Link>
        ) : null}
        <Link href="/dashboard/user/orders" className={buttonClasses("outline", "md")}>
          <ShoppingBag className="h-4 w-4" aria-hidden /> View my orders
        </Link>
      </div>

      {orderId && !cancelled ? (
        <div className="mt-6 border-t border-stone-100 pt-5">
          <p className="text-xs leading-relaxed text-stone-500">
            Changed your mind? Cancel the pending order to release the item for other buyers immediately. This only works
            while the order is still awaiting payment.
          </p>
          <Button variant="ghost" size="sm" className="mt-2 text-rose-700 hover:bg-rose-50" onClick={() => void cancelOrder()} loading={cancelling}>
            Cancel this pending order
          </Button>
        </div>
      ) : null}

      <p className="mt-5 text-xs text-stone-500">
        <Link href="/listings" className="font-medium text-brand-700 hover:underline">
          Browse other listings
        </Link>{" "}
        while you&apos;re here.
      </p>
    </div>
  );
}
