import { Suspense } from "react";
import type { Metadata } from "next";
import ListingBrowser from "@/components/ListingBrowser";
import { PageLoader } from "@/components/ui";
import { serverGetResult, unwrapServerResult } from "@/lib/server-api";
import type { Category, ListingFacets } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Browse listings",
  description:
    "Search pre-owned electronics, furniture, fashion and more on Bechedaw.com. Filter by category, price, condition and location.",
};

export default async function ListingsPage() {
  const [categoryResult, facetsResult] = await Promise.all([
    serverGetResult<{ categories: Category[] }>("/categories"),
    serverGetResult<ListingFacets>("/listings/facets"),
  ]);
  const categoryData = unwrapServerResult(categoryResult);
  const facets = unwrapServerResult(facetsResult);
  const categories = Array.isArray(categoryData?.categories) ? categoryData.categories : [];

  return (
    <div className="container-page py-10">
      <header className="mb-8 max-w-2xl">
        <p className="mb-2 text-xs font-semibold tracking-[0.18em] text-brand-700 uppercase">Marketplace</p>
        <h1 className="font-display text-4xl font-semibold tracking-tight text-stone-900">Browse listings</h1>
        <p className="mt-3 text-stone-600">
          Every listing here is approved and live. Use the filters to narrow by category, price, condition or location — search runs on the server.
        </p>
      </header>
      <Suspense fallback={<PageLoader label="Loading listings…" />}>
        <ListingBrowser categories={categories} facets={facets} />
      </Suspense>
    </div>
  );
}
