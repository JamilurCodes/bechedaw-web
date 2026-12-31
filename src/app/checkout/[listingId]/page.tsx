import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, LockKeyhole } from "lucide-react";
import CheckoutForm from "@/components/CheckoutForm";
import { requireUser } from "@/lib/session";
import { serverGetResult } from "@/lib/server-api";
import type { Listing } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Secure checkout",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage({ params }: { params: Promise<{ listingId: string }> }) {
  const { listingId } = await params;
  const user = await requireUser(`/checkout/${listingId}`);
  const result = await serverGetResult<{ listing: Listing }>(`/listings/${encodeURIComponent(listingId)}`);
  if (!result.ok) {
    if (result.reason === "not-found") notFound();
    throw new Error(result.message);
  }
  const listing = result.data.listing;
  if (!listing) notFound();

  return (
    <div className="container-page py-8">
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-sm text-stone-500">
        <Link href="/listings" className="hover:text-brand-700">
          Listings
        </Link>
        <ChevronRight className="h-4 w-4" aria-hidden />
        <Link href={`/listings/${listing.id}`} className="max-w-56 truncate hover:text-brand-700">
          {listing.title}
        </Link>
        <ChevronRight className="h-4 w-4" aria-hidden />
        <span className="font-medium text-stone-800">Checkout</span>
      </nav>

      <header className="mb-8">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">Secure checkout</h1>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-800 ring-1 ring-brand-600/20 ring-inset">
            <LockKeyhole className="h-3.5 w-3.5" aria-hidden /> Encrypted &amp; Stripe-protected
          </span>
        </div>
        <ol className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <li className="font-semibold text-brand-800">1. Shipping details</li>
          <li className="text-stone-300">→</li>
          <li className="text-stone-500">2. Pay on Stripe</li>
          <li className="text-stone-300">→</li>
          <li className="text-stone-500">3. Payment verified &amp; order confirmed</li>
        </ol>
      </header>

      <CheckoutForm
        listing={listing}
        isOwner={Boolean(listing.sellerId && listing.sellerId === user.id)}
        defaults={{ fullName: user.name || "", phone: user.phone || "", address: user.address || "" }}
      />
    </div>
  );
}
