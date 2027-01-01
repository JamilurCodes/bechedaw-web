import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FolderOpen } from "lucide-react";
import SafeImage from "@/components/SafeImage";
import { EmptyState } from "@/components/ui";
import { serverGetResult, unwrapServerResult } from "@/lib/server-api";
import type { Category } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Categories",
  description: "Explore Bechedaw.com categories — electronics, fashion, furniture, hobbies and more.",
};

export default async function CategoriesPage() {
  const categoryData = unwrapServerResult(await serverGetResult<{ categories: Category[] }>("/categories"));
  const categories = Array.isArray(categoryData?.categories) ? categoryData.categories : [];
  return (
    <div className="container-page py-10">
      <header className="mb-10 max-w-2xl">
        <p className="mb-2 text-xs font-semibold tracking-[0.18em] text-brand-700 uppercase">Explore</p>
        <h1 className="font-display text-4xl font-semibold tracking-tight text-stone-900">Shop by category</h1>
        <p className="mt-3 text-stone-600">
          Find what you need among the categories below. Every category shows how many approved listings are live right now.
        </p>
      </header>

      {categories.length === 0 ? (
        <EmptyState
          icon={<FolderOpen className="h-6 w-6" aria-hidden />}
          title="No categories yet"
          description="An administrator needs to create categories before listings can be published."
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category, index) => (
            <Link
              key={category.id}
              href={`/categories/${category.slug}`}
              className="group card overflow-hidden transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop)]"
            >
              <div className="relative aspect-[16/8] overflow-hidden bg-brand-50">
                <SafeImage
                  src={category.image}
                  alt={category.name}
                  loading={index === 0 ? "eager" : "lazy"}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-display text-xl font-semibold text-stone-900 group-hover:text-brand-800">
                    {category.name}
                  </h2>
                  <span className="shrink-0 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-800">
                    {category.listingCount ?? 0} live
                  </span>
                </div>
                {category.description ? (
                  <p className="mt-2 line-clamp-2 text-sm text-stone-600">{category.description}</p>
                ) : null}
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand-700">
                  Browse category <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
