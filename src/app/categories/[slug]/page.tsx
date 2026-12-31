import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import ListingBrowser from "@/components/ListingBrowser";
import { PageLoader } from "@/components/ui";
import { serverGetResult, unwrapServerResult } from "@/lib/server-api";
import type { Category, ListingFacets } from "@/lib/types";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const result = await serverGetResult<{ category: Category }>(`/categories/${encodeURIComponent(slug)}`);
  if (!result.ok) return { title: result.reason === "not-found" ? "Category not found" : "Category" };
  const category = result.data.category;
  if (!category) return { title: "Category not found" };
  return {
    title: category.name,
    description: category.description || `Browse ${category.name} listings on Bechedaw.com.`,
  };
}

export default async function CategoryDetailPage({ params }: Props) {
  const { slug } = await params;
  const [categoryResult, categoryListResult, facetsResult] = await Promise.all([
    serverGetResult<{ category: Category }>(`/categories/${encodeURIComponent(slug)}`),
    serverGetResult<{ categories: Category[] }>("/categories"),
    serverGetResult<ListingFacets>("/listings/facets"),
  ]);
  if (!categoryResult.ok) {
    if (categoryResult.reason === "not-found") notFound();
    throw new Error(categoryResult.message);
  }
  const categoryList = unwrapServerResult(categoryListResult);
  const facets = unwrapServerResult(facetsResult);
  const categories = Array.isArray(categoryList?.categories) ? categoryList.categories : [];
  const category = categoryResult.data.category;
  if (!category) notFound();

  return (
    <div className="container-page py-10">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-sm text-stone-500">
        <Link href="/" className="hover:text-brand-700">Home</Link>
        <ChevronRight className="h-4 w-4" aria-hidden />
        <Link href="/categories" className="hover:text-brand-700">Categories</Link>
        <ChevronRight className="h-4 w-4" aria-hidden />
        <span className="font-medium text-stone-800">{category.name}</span>
      </nav>

      <header className="mb-8 max-w-3xl">
        <p className="mb-2 text-xs font-semibold tracking-[0.18em] text-brand-700 uppercase">Category</p>
        <h1 className="font-display text-4xl font-semibold tracking-tight text-stone-900">{category.name}</h1>
        {category.description ? <p className="mt-3 text-stone-600">{category.description}</p> : null}
        <p className="mt-2 text-sm text-stone-500">
          {category.listingCount ?? 0} live listing{(category.listingCount ?? 0) === 1 ? "" : "s"} in this category
        </p>
      </header>

      <Suspense fallback={<PageLoader label="Loading listings…" />}>
        <ListingBrowser
          categories={categories}
          facets={facets}
          basePath={`/categories/${category.slug}`}
          lockedCategory={category.slug}
        />
      </Suspense>
    </div>
  );
}
