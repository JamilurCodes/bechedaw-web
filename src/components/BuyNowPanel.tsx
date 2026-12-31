"use client";

import Link from "next/link";
import { CreditCard, LockKeyhole, ShieldCheck, ShoppingBag } from "lucide-react";
import { useSession } from "@/lib/auth-client";
import { buttonClasses, Spinner } from "./ui";

type Props = {
  listingId: string;
  listingTitle: string;
  sellerId: string | null;
  status: string;
  archived?: boolean;
};

export default function BuyNowPanel({ listingId, listingTitle, sellerId, status, archived }: Props) {
  const { data: session, isPending } = useSession();
  const user = session?.user as { id?: string; role?: string } | undefined;
  const signedIn = Boolean(user?.id);
  const isOwner = signedIn && sellerId && user?.id === sellerId;
  const sold = status === "sold";
  const unavailable = archived || status !== "approved";

  return (
    <div className="card p-5 sm:p-6">
      <h2 className="font-display text-xl font-semibold text-stone-900">Ready to make it yours?</h2>
      <p className="mt-1.5 text-sm text-stone-600">
        Secure card checkout via Stripe. The item is reserved for you while you complete payment.
      </p>

      <div className="mt-5 space-y-3">
        {isPending ? (
          <div className="flex h-12 items-center justify-center rounded-xl bg-stone-100 text-stone-500">
            <Spinner className="h-5 w-5" />
          </div>
        ) : sold ? (
          <div className="rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-center text-sm font-medium text-stone-700">
            This item has been sold.
          </div>
        ) : unavailable ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-center text-sm font-medium text-amber-900">
            This listing isn&apos;t available for purchase right now.
          </div>
        ) : !signedIn ? (
          <>
            <Link
              href={`/login?next=${encodeURIComponent(`/checkout/${listingId}`)}`}
              className={buttonClasses("primary", "lg", "w-full")}
            >
              <ShoppingBag className="h-5 w-5" aria-hidden /> Sign in to buy
            </Link>
            <p className="text-center text-xs text-stone-500">
              New to Bechedaw?{" "}
              <Link
                href={`/register?next=${encodeURIComponent(`/checkout/${listingId}`)}`}
                className="font-medium text-brand-700 hover:underline"
              >
                Create a free account
              </Link>
            </p>
          </>
        ) : isOwner ? (
          <div className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-center text-sm font-medium text-brand-900">
            This is your own listing. You can&apos;t buy it.
          </div>
        ) : (
          <Link href={`/checkout/${listingId}`} className={buttonClasses("primary", "lg", "w-full")}>
            <CreditCard className="h-5 w-5" aria-hidden /> Buy now
          </Link>
        )}
      </div>

      <ul className="mt-5 space-y-2.5 border-t border-stone-100 pt-5 text-sm text-stone-600">
        <li className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden />
          Payment is verified directly with Stripe before order <span className="sr-only">{listingTitle}</span> is confirmed.
        </li>
        <li className="flex items-start gap-2.5">
          <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden />
          You enter card details on Stripe&apos;s secure checkout page — never on Bechedaw.
        </li>
        <li className="flex items-start gap-2.5">
          <ShoppingBag className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden />
          Track shipping in your dashboard and leave a review once it arrives.
        </li>
      </ul>
    </div>
  );
}
