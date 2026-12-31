import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BadgeCheck,
  CalendarDays,
  ChevronRight,
  Eye,
  MapPin,
  MessageSquareQuote,
  ShieldCheck,
  Star,
  Tag,
} from "lucide-react";
import ListingGallery from "@/components/ListingGallery";
import BuyNowPanel from "@/components/BuyNowPanel";
import WishlistButton from "@/components/WishlistButton";
import ListingCard from "@/components/ListingCard";
import { Badge, StatusBadge } from "@/components/ui";
import { serverGetOptional, serverGetResult } from "@/lib/server-api";
import { CONDITION_LABELS, formatDate, formatMoney, statusLabel, timeAgo } from "@/lib/format";
import type { Listing, ListingPage, ListingReviews } from "@/lib/types";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const result = await serverGetResult<{ listing: Listing }>(`/listings/${encodeURIComponent(id)}`);
  if (!result.ok) return { title: result.reason === "not-found" ? "Listing not found" : "Listing" };
  const listing = result.data.listing;
  if (!listing) return { title: "Listing not found" };
  return {
    title: listing.title,
    description: listing.description.slice(0, 160),
    openGraph: {
      title: listing.title,
      description: listing.description.slice(0, 160),
      images: listing.images?.[0] ? [listing.images[0]] : undefined,
    },
  };
}

function Stars({ rating, className = "h-4 w-4" }: { rating: number; className?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`${className} ${i < Math.round(rating) ? "fill-accent-400 text-accent-400" : "text-stone-300"}`}
          aria-hidden
        />
      ))}
    </span>
  );
}

export default async function ListingDetailPage({ params }: Props) {
  const { id } = await params;
  const result = await serverGetResult<{ listing: Listing }>(`/listings/${encodeURIComponent(id)}`);
  if (!result.ok) {
    if (result.reason === "not-found") notFound();
    throw new Error(result.message);
  }
  const listing = result.data.listing;
  if (!listing) notFound();

  const [reviews, related] = await Promise.all([
    serverGetOptional<ListingReviews>(`/listings/${listing.id}/reviews?limit=5`),
    listing.category
      ? serverGetOptional<ListingPage>(`/listings?category=${listing.category.slug}&limit=4&sort=newest`)
      : Promise.resolve(null),
  ]);
  const reviewData: ListingReviews = reviews || {
    items: [],
    summary: { average: 0, count: 0 },
    meta: { page: 1, pageSize: 5, total: 0, totalPages: 0, hasPrev: false, hasNext: false },
  };
  const relatedItems = (related?.items || []).filter((item) => item.id !== listing.id).slice(0, 4);

  return (
    <div className="container-page py-8">
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-sm text-stone-500">
        <Link href="/" className="hover:text-brand-700">Home</Link>
        <ChevronRight className="h-4 w-4" aria-hidden />
        <Link href="/listings" className="hover:text-brand-700">Listings</Link>
        {listing.category ? (
          <>
            <ChevronRight className="h-4 w-4" aria-hidden />
            <Link href={`/categories/${listing.category.slug}`} className="hover:text-brand-700">
              {listing.category.name}
            </Link>
          </>
        ) : null}
        <ChevronRight className="h-4 w-4" aria-hidden />
        <span className="max-w-56 truncate font-medium text-stone-800">{listing.title}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1.55fr_1fr] lg:items-start">
        {/* Left column */}
        <div className="min-w-0 space-y-6">
          <ListingGallery images={listing.images} title={listing.title} />

          <section className="card p-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-brand-50 text-brand-800 ring-brand-600/20">{CONDITION_LABELS[listing.condition] || listing.condition}</Badge>
              {listing.category ? (
                <Link href={`/categories/${listing.category.slug}`}>
                  <Badge className="bg-stone-100 text-stone-700 ring-stone-500/20 transition hover:bg-brand-50 hover:text-brand-800">
                    <Tag className="h-3 w-3" aria-hidden /> {listing.category.name}
                  </Badge>
                </Link>
              ) : null}
              {listing.isFeatured ? <Badge className="bg-accent-100 text-accent-900 ring-accent-500/30">Featured</Badge> : null}
              {listing.status !== "approved" ? <StatusBadge status={listing.status} /> : null}
            </div>
            <h1 className="mt-4 font-display text-3xl leading-tight font-semibold tracking-tight text-stone-900 sm:text-4xl">
              {listing.title}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-stone-600">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-brand-600" aria-hidden /> {listing.location}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Eye className="h-4 w-4 text-stone-400" aria-hidden /> {listing.views} view{listing.views === 1 ? "" : "s"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4 text-stone-400" aria-hidden /> Listed {timeAgo(listing.createdAt)}
              </span>
            </div>

            <div className="mt-6 border-t border-stone-100 pt-6">
              <h2 className="font-display text-xl font-semibold text-stone-900">Description</h2>
              <p className="mt-3 leading-relaxed whitespace-pre-line text-stone-700">{listing.description}</p>
            </div>

            <dl className="mt-6 grid gap-4 border-t border-stone-100 pt-6 sm:grid-cols-3">
              <div className="rounded-xl bg-cream p-3.5">
                <dt className="text-xs font-medium tracking-wide text-stone-500 uppercase">Condition</dt>
                <dd className="mt-1 font-semibold text-stone-900">{CONDITION_LABELS[listing.condition] || statusLabel(listing.condition)}</dd>
              </div>
              <div className="rounded-xl bg-cream p-3.5">
                <dt className="text-xs font-medium tracking-wide text-stone-500 uppercase">Location</dt>
                <dd className="mt-1 font-semibold text-stone-900">{listing.location}</dd>
              </div>
              <div className="rounded-xl bg-cream p-3.5">
                <dt className="text-xs font-medium tracking-wide text-stone-500 uppercase">Category</dt>
                <dd className="mt-1 font-semibold text-stone-900">{listing.category?.name || "Uncategorized"}</dd>
              </div>
            </dl>
          </section>

          {/* Seller card */}
          <section className="card flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-brand-100 text-xl font-bold text-brand-800">
                {listing.seller?.profileImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={listing.seller.profileImage} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  (listing.seller?.name || "B").charAt(0).toUpperCase()
                )}
              </span>
              <div>
                <p className="text-xs font-medium tracking-wide text-stone-500 uppercase">Sold by</p>
                <p className="flex items-center gap-1.5 font-display text-xl font-semibold text-stone-900">
                  {listing.seller?.name || "Bechedaw seller"}
                  {listing.seller?.verified ? <BadgeCheck className="h-5 w-5 text-brand-600" aria-label="Verified seller" /> : null}
                </p>
                <p className="mt-0.5 text-sm text-stone-500">
                  {listing.seller?.verified ? "Verified seller" : "Bechedaw member"}
                  {listing.seller?.memberSince ? ` · Member since ${formatDate(listing.seller.memberSince)}` : ""}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-900">
              <ShieldCheck className="h-5 w-5 shrink-0 text-brand-700" aria-hidden />
              <span>Payments are held and verified by Bechedaw before the order is confirmed.</span>
            </div>
          </section>

          {/* Reviews */}
          <section className="card p-6" id="reviews">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold text-stone-900">Buyer reviews</h2>
                <p className="mt-1 text-sm text-stone-600">
                  Only buyers with a delivered, paid order for this listing can leave a review.
                </p>
              </div>
              {reviewData.summary.count > 0 ? (
                <div className="flex items-center gap-2 rounded-xl bg-cream px-4 py-2.5">
                  <Stars rating={reviewData.summary.average} />
                  <span className="font-semibold text-stone-900">{reviewData.summary.average.toFixed(1)}</span>
                  <span className="text-sm text-stone-500">({reviewData.summary.count})</span>
                </div>
              ) : null}
            </div>

            {reviewData.items.length === 0 ? (
              <div className="mt-5 flex items-center gap-3 rounded-xl border border-dashed border-stone-300 px-4 py-6 text-sm text-stone-600">
                <MessageSquareQuote className="h-5 w-5 shrink-0 text-stone-400" aria-hidden />
                No reviews yet. Reviews appear here after buyers confirm delivery.
              </div>
            ) : (
              <ul className="mt-5 divide-y divide-stone-100">
                {reviewData.items.map((review) => (
                  <li key={review.id} className="py-5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-sm font-bold text-brand-800">
                          {(review.reviewer?.name || "B").charAt(0).toUpperCase()}
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-stone-900">{review.reviewer?.name || "Bechedaw buyer"}</p>
                          <div className="mt-0.5 flex items-center gap-2">
                            <Stars rating={review.rating} className="h-3.5 w-3.5" />
                            <span className="text-xs text-stone-500">{timeAgo(review.createdAt)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-stone-700">{review.comment}</p>
                  </li>
                ))}
              </ul>
            )}
            {reviewData.meta.total > reviewData.items.length ? (
              <p className="mt-4 text-sm text-stone-500">
                Showing {reviewData.items.length} of {reviewData.meta.total} reviewData.
              </p>
            ) : null}
          </section>
        </div>

        {/* Right column */}
        <aside className="space-y-5 lg:sticky lg:top-24">
          <div className="card p-5 sm:p-6">
            <p className="text-xs font-medium tracking-wide text-stone-500 uppercase">Price</p>
            <p className="mt-1 font-sans text-4xl font-bold tracking-tight text-brand-900">
              {formatMoney(listing.price, listing.currency)}
            </p>
            <p className="mt-1 text-sm text-stone-500">
              {listing.rating.count > 0 ? (
                <span className="inline-flex items-center gap-1.5">
                  <Stars rating={listing.rating.average} className="h-3.5 w-3.5" />
                  <span className="font-medium text-stone-700">{listing.rating.average.toFixed(1)}</span> · {listing.rating.count} review
                  {listing.rating.count === 1 ? "" : "s"}
                </span>
              ) : (
                "No reviews yet"
              )}
            </p>
            <div className="mt-4 flex items-center gap-2 text-sm text-stone-700">
              <MapPin className="h-4 w-4 text-brand-600" aria-hidden /> {listing.location}
              <span className="text-stone-300">·</span>
              <Badge className="bg-stone-100 text-stone-700 ring-stone-500/20">
                {CONDITION_LABELS[listing.condition] || listing.condition}
              </Badge>
            </div>
          </div>

          <WishlistButton listingId={listing.id} />

          <BuyNowPanel
            listingId={listing.id}
            listingTitle={listing.title}
            sellerId={listing.sellerId}
            status={listing.status}
            archived={listing.archived}
          />

          <div className="rounded-2xl border border-brand-200 bg-brand-50 p-5 text-sm text-brand-900">
            <p className="flex items-center gap-2 font-semibold">
              <ShieldCheck className="h-4 w-4" aria-hidden /> Buying safely on Bechedaw
            </p>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-brand-900/80">
              <li>Never send money outside Bechedaw checkout.</li>
              <li>Check the item when it arrives before confirming delivery.</li>
              <li>Report problems from your order page so support can help.</li>
            </ul>
          </div>
        </aside>
      </div>

      {relatedItems.length > 0 ? (
        <section className="mt-16">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="mb-1 text-xs font-semibold tracking-[0.18em] text-brand-700 uppercase">More like this</p>
              <h2 className="font-display text-2xl font-semibold text-stone-900">Similar listings</h2>
            </div>
            <Link href={`/categories/${listing.category?.slug || ""}`} className="text-sm font-medium text-brand-700 hover:underline">
              View category
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {relatedItems.map((item) => (
              <ListingCard key={item.id} listing={item} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
