"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { BadgeCheck, MapPin, Star } from "lucide-react";
import SafeImage from "./SafeImage";
import { Badge } from "./ui";
import { CONDITION_LABELS, formatMoney, statusLabel } from "@/lib/format";
import type { Listing } from "@/lib/types";

export default function ListingCard({ listing, compact = false, eager = false }: { listing: Listing; compact?: boolean; eager?: boolean }) {
  const image = listing.images?.[0];
  const sold = listing.status === "sold";
  return (
    <motion.article
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.99 }}
      transition={{ type: "spring", stiffness: 380, damping: 28 }}
      className="group card flex h-full flex-col overflow-hidden transition-shadow duration-200 hover:shadow-[var(--shadow-pop)]"
    >
      <Link href={`/listings/${listing.id}`} className="relative block aspect-[4/3] overflow-hidden bg-stone-100">
        <SafeImage
          src={image}
          alt={listing.title}
          loading={eager ? "eager" : "lazy"}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {listing.isFeatured && !sold ? <Badge className="bg-accent-400 text-brand-950 ring-accent-500/30">Featured</Badge> : null}
          {sold ? <Badge className="bg-stone-900 text-white ring-stone-900/20">Sold</Badge> : null}
        </div>
        <div className="absolute right-3 bottom-3">
          <Badge className="bg-white/95 text-stone-800 ring-stone-900/10 backdrop-blur">
            {CONDITION_LABELS[listing.condition] || statusLabel(listing.condition)}
          </Badge>
        </div>
      </Link>
      <div className={`flex flex-1 flex-col ${compact ? "p-4" : "p-4 sm:p-5"}`}>
        <div className="flex items-start justify-between gap-3">
          <Link href={`/listings/${listing.id}`} className="min-w-0">
            <h3 className="line-clamp-2 font-display text-lg leading-snug font-semibold text-stone-900 transition group-hover:text-brand-700">
              {listing.title}
            </h3>
          </Link>
        </div>
        <p className="mt-2 font-sans text-xl font-bold tracking-tight text-brand-800">
          {formatMoney(listing.price, listing.currency)}
        </p>
        {!compact && listing.description ? (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-stone-600">{listing.description}</p>
        ) : null}

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-stone-500">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" aria-hidden /> {listing.location}
          </span>
          {listing.category ? (
            <Link href={`/categories/${listing.category.slug}`} className="rounded-full bg-stone-100 px-2 py-0.5 text-stone-600 transition hover:bg-brand-50 hover:text-brand-700">
              {listing.category.name}
            </Link>
          ) : null}
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-stone-100 pt-3 text-xs text-stone-500">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <span className="truncate">{listing.seller?.name || "Bechedaw seller"}</span>
            {listing.seller?.verified ? (
              <BadgeCheck className="h-4 w-4 shrink-0 text-brand-600" aria-label="Verified seller" />
            ) : null}
          </span>
          {listing.rating?.count > 0 ? (
            <span className="inline-flex shrink-0 items-center gap-1 font-medium text-stone-700">
              <Star className="h-3.5 w-3.5 fill-accent-400 text-accent-400" aria-hidden />
              {listing.rating.average.toFixed(1)}
              <span className="font-normal text-stone-400">({listing.rating.count})</span>
            </span>
          ) : (
            <span className="shrink-0 text-stone-400">New listing</span>
          )}
        </div>
      </div>
    </motion.article>
  );
}
