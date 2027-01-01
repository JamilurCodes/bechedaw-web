"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Filter, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import ListingCard from "./ListingCard";
import { Button, EmptyState, ErrorAlert, Input, Pagination, Select, Spinner } from "./ui";
import { ApiError, apiFetch } from "@/lib/api";
import { CONDITIONS, CONDITION_LABELS } from "@/lib/format";
import type { Category, ListingFacets, ListingPage } from "@/lib/types";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "popular", label: "Most popular" },
];

const EMPTY_PAGE: ListingPage = {
  items: [],
  meta: { page: 1, pageSize: 12, total: 0, totalPages: 0, hasPrev: false, hasNext: false },
};

type Props = {
  categories: Category[];
  facets?: ListingFacets | null;
  basePath?: string;
  lockedCategory?: string;
};

export default function ListingBrowser({ categories, facets, basePath = "/listings", lockedCategory }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();

  const [data, setData] = useState<ListingPage>(EMPTY_PAGE);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const qParam = searchParams.get("q") || "";
  const [searchText, setSearchText] = useState(qParam);
  const [minText, setMinText] = useState(searchParams.get("minPrice") || "");
  const [maxText, setMaxText] = useState(searchParams.get("maxPrice") || "");
  const lastPushedQ = useRef(qParam);

  const category = lockedCategory || searchParams.get("category") || "";
  const condition = searchParams.get("condition") || "";
  const location = searchParams.get("location") || "";
  const minPrice = searchParams.get("minPrice") || "";
  const maxPrice = searchParams.get("maxPrice") || "";
  const sort = searchParams.get("sort") || "newest";

  // Keep text inputs in sync when URL changes from back/forward/clear actions.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchText(qParam);
      setMinText(minPrice);
      setMaxText(maxPrice);
      lastPushedQ.current = qParam;
    }, 0);
    return () => window.clearTimeout(timer);
  }, [qParam, minPrice, maxPrice]);

  const updateParams = useCallback(
    (patch: Record<string, string | null>, options: { resetPage?: boolean } = {}) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(patch)) {
        if (lockedCategory && key === "category") continue;
        if (value === null || value === "") params.delete(key);
        else params.set(key, value);
      }
      if (options.resetPage !== false) params.delete("page");
      const qs = params.toString();
      router.replace(qs ? `${basePath}?${qs}` : basePath, { scroll: false });
    },
    [basePath, lockedCategory, router, searchParams],
  );

  // Debounce free-text inputs into the URL (which drives the server query).
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = searchText.trim();
      if (next !== lastPushedQ.current) {
        lastPushedQ.current = next;
        updateParams({ q: next || null });
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [searchText, updateParams]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if ((minText.trim() || "") !== minPrice) updateParams({ minPrice: minText.trim() || null });
      if ((maxText.trim() || "") !== maxPrice) updateParams({ maxPrice: maxText.trim() || null });
    }, 550);
    return () => window.clearTimeout(timer);
  }, [minText, maxText, minPrice, maxPrice, updateParams]);

  // Fetch from the Express search endpoint whenever the URL query changes.
  useEffect(() => {
    let cancelled = false;
    let controller: AbortController | null = null;
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(queryString);
      if (lockedCategory) params.set("category", lockedCategory);
      params.set("limit", "12");
      controller = new AbortController();
      setLoading(true);
      setError(null);
      apiFetch<ListingPage>("/listings", {
        query: Object.fromEntries(params.entries()),
        auth: "optional",
        signal: controller.signal,
      })
        .then((result) => {
          if (cancelled) return;
          setData(result);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          setError(err instanceof ApiError ? err.message : "Could not load listings. Please try again.");
          setData(EMPTY_PAGE);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller?.abort();
    };
  }, [queryString, lockedCategory]);

  const activeFilters = useMemo(() => {
    const chips: Array<{ key: string; label: string; clear: () => void }> = [];
    if (!lockedCategory && category) {
      const cat = categories.find((c) => c.slug === category);
      chips.push({ key: "category", label: `Category: ${cat?.name || category}`, clear: () => updateParams({ category: null }) });
    }
    if (condition) chips.push({ key: "condition", label: `Condition: ${CONDITION_LABELS[condition as keyof typeof CONDITION_LABELS] || condition}`, clear: () => updateParams({ condition: null }) });
    if (location) chips.push({ key: "location", label: `Location: ${location}`, clear: () => updateParams({ location: null }) });
    if (minPrice) chips.push({ key: "minPrice", label: `Min price: ${minPrice}`, clear: () => updateParams({ minPrice: null }) });
    if (maxPrice) chips.push({ key: "maxPrice", label: `Max price: ${maxPrice}`, clear: () => updateParams({ maxPrice: null }) });
    return chips;
  }, [category, categories, condition, location, maxPrice, minPrice, lockedCategory, updateParams]);

  const hasFilters = Boolean(category || condition || location || minPrice || maxPrice || qParam || sort !== "newest");
  const clearAll = () => {
    setSearchText("");
    setMinText("");
    setMaxText("");
    lastPushedQ.current = "";
    const params = new URLSearchParams();
    if (lockedCategory) params.set("category", lockedCategory);
    const qs = params.toString();
    router.replace(qs ? `${basePath}?${qs}` : basePath, { scroll: false });
  };

  const buildPageHref = (target: number) => {
    const params = new URLSearchParams(queryString);
    if (target <= 1) params.delete("page");
    else params.set("page", String(target));
    const qs = params.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  };

  const filterPanel = (prefix: "desktop" | "mobile") => (
    <div className="space-y-5">
      <div>
        <label htmlFor={`${prefix}-filter-category`} className="field-label">
          Category
        </label>
        <Select
          id={`${prefix}-filter-category`}
          value={category}
          disabled={Boolean(lockedCategory)}
          onChange={(event) => updateParams({ category: event.target.value || null })}
        >
          <option value="">All categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </Select>
      </div>

      <div>
        <label htmlFor={`${prefix}-filter-condition`} className="field-label">
          Condition
        </label>
        <Select id={`${prefix}-filter-condition`} value={condition} onChange={(event) => updateParams({ condition: event.target.value || null })}>
          <option value="">Any condition</option>
          {CONDITIONS.map((value) => (
            <option key={value} value={value}>
              {CONDITION_LABELS[value]}
              {facets?.conditions?.find((c) => c.condition === value)?.count
                ? ` (${facets.conditions.find((c) => c.condition === value)?.count})`
                : ""}
            </option>
          ))}
        </Select>
      </div>

      <div>
        <label htmlFor={`${prefix}-filter-location`} className="field-label">
          Location
        </label>
        <Input
          id={`${prefix}-filter-location`}
          list={`${prefix}-facet-locations`}
          value={location}
          placeholder="e.g. Dhaka"
          onChange={(event) => updateParams({ location: event.target.value })}
        />
        <datalist id={`${prefix}-facet-locations`}>
          {facets?.locations?.map((item) => (
            <option key={item.location} value={item.location} />
          ))}
        </datalist>
      </div>

      <div>
        <span className="field-label">Price range</span>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor={`${prefix}-filter-min`} className="sr-only">
              Minimum price
            </label>
            <Input
              id={`${prefix}-filter-min`}
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              placeholder="Min"
              value={minText}
              onChange={(event) => setMinText(event.target.value.replace(/[^\d.]/g, ""))}
            />
          </div>
          <div>
            <label htmlFor={`${prefix}-filter-max`} className="sr-only">
              Maximum price
            </label>
            <Input
              id={`${prefix}-filter-max`}
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              placeholder="Max"
              value={maxText}
              onChange={(event) => setMaxText(event.target.value.replace(/[^\d.]/g, ""))}
            />
          </div>
        </div>
        {facets?.priceRange && facets.priceRange.max > 0 ? (
          <p className="mt-1.5 text-xs text-stone-500">
            Live prices range from {facets.priceRange.min.toLocaleString("en-US")} to {facets.priceRange.max.toLocaleString("en-US")}.
          </p>
        ) : null}
      </div>

      {hasFilters ? (
        <Button type="button" variant="outline" size="sm" onClick={clearAll} className="w-full">
          <RotateCcw className="h-4 w-4" aria-hidden /> Clear all filters
        </Button>
      ) : null}
    </div>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[270px_1fr]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block">
        <div className="card sticky top-24 p-5">
          <div className="mb-4 flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-brand-700" aria-hidden />
            <h2 className="font-display text-lg font-semibold text-stone-900">Filters</h2>
          </div>
          {filterPanel("desktop")}
        </div>
      </aside>

      <div className="min-w-0">
        {/* Search + sort toolbar */}
        <div className="card mb-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" aria-hidden />
            <label htmlFor="listing-search" className="sr-only">
              Search listings
            </label>
            <Input
              id="listing-search"
              type="search"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Search in titles and descriptions…"
              className="pl-10"
              maxLength={100}
            />
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="md"
              className="lg:hidden"
              onClick={() => setShowFilters((value) => !value)}
              aria-controls="mobile-listing-filters"
              aria-expanded={showFilters}
            >
              <Filter className="h-4 w-4" aria-hidden /> Filters
              {activeFilters.length ? (
                <span className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-700 px-1 text-[10px] font-bold text-white">
                  {activeFilters.length}
                </span>
              ) : null}
            </Button>
            <label htmlFor="listing-sort" className="sr-only">
              Sort by
            </label>
            <Select
              id="listing-sort"
              value={sort}
              onChange={(event) => updateParams({ sort: event.target.value === "newest" ? null : event.target.value })}
              className="min-w-40"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {/* Mobile filters */}
        {showFilters ? (
          <div id="mobile-listing-filters" className="card mb-5 p-5 lg:hidden">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-stone-900">Filters</h2>
              <button type="button" onClick={() => setShowFilters(false)} className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100" aria-label="Close filters">
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            {filterPanel("mobile")}
            <Button type="button" className="mt-5 w-full" onClick={() => setShowFilters(false)}>
              Show results
            </Button>
          </div>
        ) : null}

        {/* Active filter chips */}
        {activeFilters.length > 0 ? (
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {activeFilters.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.clear}
                className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-800 transition hover:bg-brand-100"
              >
                {chip.label}
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            ))}
            {qParam ? (
              <button
                type="button"
                onClick={() => {
                  setSearchText("");
                  lastPushedQ.current = "";
                  updateParams({ q: null });
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-800 transition hover:bg-brand-100"
              >
                Search: {qParam}
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            ) : null}
          </div>
        ) : null}

        <ErrorAlert message={error} />

        {/* Results header */}
        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="text-sm text-stone-600" aria-live="polite">
            {loading && !data.items.length ? (
              "Searching listings…"
            ) : (
              <>
                <span className="font-semibold text-stone-900">{data.meta.total.toLocaleString("en-US")}</span> listing
                {data.meta.total === 1 ? "" : "s"} found
                {data.meta.totalPages > 1 ? ` · page ${data.meta.page} of ${data.meta.totalPages}` : ""}
              </>
            )}
          </p>
          {loading ? <Spinner className="h-4 w-4 text-brand-600" /> : null}
        </div>

        {/* Grid */}
        {loading && !data.items.length ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-hidden>
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="card overflow-hidden">
                <div className="aspect-[4/3] animate-pulse bg-stone-200/70" />
                <div className="space-y-2.5 p-4">
                  <div className="h-4 w-3/4 animate-pulse rounded bg-stone-200/70" />
                  <div className="h-5 w-1/3 animate-pulse rounded bg-stone-200/70" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-stone-100" />
                </div>
              </div>
            ))}
          </div>
        ) : data.items.length === 0 ? (
          <EmptyState
            icon={<Search className="h-6 w-6" aria-hidden />}
            title="No listings match those filters"
            description="Try a different keyword, a wider price range, or clear a filter or two. New items are added regularly."
            action={
              hasFilters ? (
                <Button type="button" variant="outline" onClick={clearAll}>
                  <RotateCcw className="h-4 w-4" aria-hidden /> Reset filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className={`grid gap-5 transition-opacity sm:grid-cols-2 xl:grid-cols-3 ${loading ? "opacity-60" : "opacity-100"}`}>
            {data.items.map((listing, index) => (
              <ListingCard key={listing.id} listing={listing} eager={index === 0} />
            ))}
          </div>
        )}

        <Pagination meta={data.meta} buildHref={buildPageHref} className="mt-8" />
      </div>
    </div>
  );
}
