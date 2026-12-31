import Link from "next/link";
import { Compass } from "lucide-react";
import { buttonClasses } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="container-page flex flex-col items-center justify-center py-24 text-center">
      <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
        <Compass className="h-8 w-8" aria-hidden />
      </span>
      <p className="text-sm font-semibold tracking-[0.18em] text-brand-700 uppercase">404 — Page not found</p>
      <h1 className="mt-3 font-display text-4xl font-semibold text-stone-900 sm:text-5xl">We couldn&apos;t find that page</h1>
      <p className="mt-4 max-w-md text-stone-600">
        The listing may have been sold or removed, or the link might be mistyped. Try browsing fresh finds instead.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/listings" className={buttonClasses("primary", "md")}>
          Browse listings
        </Link>
        <Link href="/" className={buttonClasses("outline", "md")}>
          Back to home
        </Link>
      </div>
    </div>
  );
}
