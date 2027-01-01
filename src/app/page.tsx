import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Bot,
  CreditCard,
  MessageSquareQuote,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Truck,
  UserPlus,
  Users,
} from "lucide-react";
import ListingCard from "@/components/ListingCard";
import { Reveal } from "@/components/MotionPrimitives";
import { buttonClasses, SectionHeading } from "@/components/ui";
import { serverGetResult, unwrapServerResult } from "@/lib/server-api";
import type { Category, Listing, ListingPage, Review } from "@/lib/types";
import { timeAgo } from "@/lib/format";

export const dynamic = "force-dynamic";

type HomeData = {
  categories: Category[];
  featured: Listing[];
  latest: ListingPage;
  popular: Listing[];
  reviews: Review[];
};

async function loadHome(): Promise<HomeData> {
  const [categoryResult, featuredResult, latestResult, popularResult, reviewsResult] = await Promise.all([
    serverGetResult<{ categories: Category[] }>("/categories"),
    serverGetResult<ListingPage>("/listings?featured=true&limit=4&sort=newest"),
    serverGetResult<ListingPage>("/listings?limit=8&sort=newest"),
    serverGetResult<ListingPage>("/listings?limit=4&sort=popular"),
    serverGetResult<{ reviews: Review[] }>("/reviews/recent?limit=3"),
  ]);
  const categoryData = unwrapServerResult(categoryResult);
  const featuredPage = unwrapServerResult(featuredResult);
  const latest = unwrapServerResult(latestResult);
  const popularPage = unwrapServerResult(popularResult);
  const recent = unwrapServerResult(reviewsResult);
  return {
    categories: Array.isArray(categoryData?.categories) ? categoryData.categories : [],
    featured: Array.isArray(featuredPage?.items) ? featuredPage.items : [],
    latest,
    popular: Array.isArray(popularPage?.items) ? popularPage.items : [],
    reviews: Array.isArray(recent?.reviews) ? recent.reviews : [],
  };
}

export default async function HomePage() {
  const { categories, featured, latest, popular, reviews } = await loadHome();
  const liveCount = latest.meta.total;
  const spotlight = (featured.length ? featured : latest.items).slice(0, 2);
  const activeCategories = categories.filter((c) => (c.listingCount || 0) > 0).slice(0, 8);
  const categoryRail = activeCategories.length ? activeCategories : categories.slice(0, 8);
  const popularItems = popular.filter((p) => p.views > 0).slice(0, 4);

  return (
    <>
      {/* ------------------------------- Hero ------------------------------- */}
      <section className="relative overflow-hidden border-b border-stone-200/70 bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 text-white">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-32 -right-24 h-96 w-96 rounded-full bg-accent-400/20 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-brand-400/20 blur-3xl"
        />
        <div className="container-page relative grid items-center gap-12 py-16 lg:grid-cols-[1.15fr_0.85fr] lg:py-24">
          <Reveal immediate>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-brand-50">
              <Sparkles className="h-3.5 w-3.5 text-accent-300" aria-hidden />
              Community marketplace for pre-owned goods
            </span>
            <h1 className="mt-5 font-display text-4xl leading-[1.08] font-semibold tracking-tight sm:text-5xl lg:text-6xl">
              Good things deserve <span className="text-accent-300">a second owner.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-brand-50/85 sm:text-lg">
              Buy and sell pre-owned electronics, furniture, fashion and more from verified sellers in your community.
              Every listing is moderated, every card payment is secured by Stripe, and Bechedaw Assistant helps you
              find the right item.
            </p>

            <form
              action="/listings"
              method="get"
              className="mt-8 flex flex-col gap-3 rounded-2xl bg-white/10 p-3 backdrop-blur-sm sm:flex-row sm:items-center"
              role="search"
              aria-label="Search listings"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-stone-400" aria-hidden />
                <label htmlFor="hero-search" className="sr-only">
                  Search listings
                </label>
                <input
                  id="hero-search"
                  name="q"
                  type="search"
                  placeholder="Search phones, bikes, furniture…"
                  className="h-12 w-full rounded-xl border-0 bg-white pr-4 pl-11 text-sm text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:ring-accent-300 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="hero-category" className="sr-only">
                  Category
                </label>
                <select
                  id="hero-category"
                  name="category"
                  defaultValue=""
                  className="h-12 w-full rounded-xl border-0 bg-white px-3.5 text-sm text-stone-800 focus:ring-2 focus:ring-accent-300 focus:outline-none sm:w-44"
                >
                  <option value="">All categories</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.slug}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
              <button type="submit" className={buttonClasses("accent", "lg", "h-12 px-5")}>
                Search
              </button>
            </form>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/register?intent=sell" className={buttonClasses("accent", "lg")}>
                <Store className="h-5 w-5" aria-hidden /> Start Selling
              </Link>
              <Link
                href="/listings"
                className={buttonClasses(
                  "outline",
                  "lg",
                  "border-white/25 bg-white/10 text-white hover:border-white/40 hover:bg-white/20",
                )}
              >
                Explore Listings <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>

            <dl className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-sm">
              <div>
                <dt className="text-brand-100/70">Live listings</dt>
                <dd className="font-display text-2xl font-semibold text-white">{liveCount.toLocaleString("en-US")}</dd>
              </div>
              <div>
                <dt className="text-brand-100/70">Categories</dt>
                <dd className="font-display text-2xl font-semibold text-white">{categories.length}</dd>
              </div>
              <div>
                <dt className="text-brand-100/70">Community reviews</dt>
                <dd className="font-display text-2xl font-semibold text-white">
                  {reviews.length > 0 ? `${reviews.length}+ recent` : "Growing"}
                </dd>
              </div>
            </dl>
          </Reveal>

          <Reveal immediate delay={0.12} className="relative hidden lg:block">
            {spotlight.length > 0 ? (
              <div className="relative mx-auto max-w-sm">
                <div className="absolute -top-5 -left-6 z-10 flex items-center gap-2 rounded-2xl border border-white/15 bg-white/95 px-3.5 py-2.5 text-xs font-semibold text-brand-900 shadow-xl backdrop-blur">
                  <ShieldCheck className="h-4 w-4 text-brand-600" aria-hidden /> Moderated &amp; verified
                </div>
                <div className="space-y-4">
                  {spotlight.map((listing, index) => (
                    <div
                      key={listing.id}
                      className={index === 0 ? "translate-x-2" : "-translate-x-4 scale-[0.95] opacity-95"}
                    >
                      <ListingCard listing={listing} compact eager={index === 0} />
                    </div>
                  ))}
                </div>
                <div className="absolute -right-4 -bottom-5 z-10 flex items-center gap-2 rounded-2xl border border-white/15 bg-white/95 px-3.5 py-2.5 text-xs font-semibold text-brand-900 shadow-xl">
                  <CreditCard className="h-4 w-4 text-brand-600" aria-hidden /> Secure Stripe checkout
                </div>
              </div>
            ) : (
              <div className="mx-auto max-w-md rounded-3xl border border-white/15 bg-white/10 p-8 backdrop-blur">
                <Store className="h-10 w-10 text-accent-300" aria-hidden />
                <h2 className="mt-5 font-display text-2xl font-semibold">A marketplace built on trust</h2>
                <ul className="mt-5 space-y-3.5 text-sm text-brand-50/85">
                  <li className="flex gap-3">
                    <BadgeCheck className="mt-0.5 h-5 w-5 shrink-0 text-accent-300" aria-hidden />
                    Verified sellers and admin-moderated listings
                  </li>
                  <li className="flex gap-3">
                    <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-accent-300" aria-hidden />
                    Card payments verified directly with Stripe
                  </li>
                  <li className="flex gap-3">
                    <Bot className="mt-0.5 h-5 w-5 shrink-0 text-accent-300" aria-hidden />
                    Bechedaw Assistant recommends only live listings
                  </li>
                </ul>
                <Link href="/register?intent=sell" className={buttonClasses("accent", "md", "mt-7 w-full")}>
                  Start selling today
                </Link>
              </div>
            )}
          </Reveal>
        </div>
      </section>

      {/* --------------------------- Trust strip --------------------------- */}
      <section className="border-b border-stone-200/70 bg-white">
        <div className="container-page grid gap-6 py-7 sm:grid-cols-3">
          {[
            { icon: BadgeCheck, title: "Verified sellers", text: "Seller applications and business details are reviewed by admins." },
            { icon: ShieldCheck, title: "Moderated listings", text: "Every new or edited listing is checked before it goes live." },
            { icon: CreditCard, title: "Secure payments", text: "Prices come from the listing; payments are verified with Stripe." },
          ].map((item) => (
            <div key={item.title} className="flex items-start gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <item.icon className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-stone-900">{item.title}</h3>
                <p className="mt-0.5 text-sm text-stone-600">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ----------------------------- Categories --------------------------- */}
      <section className="container-page py-16">
        <SectionHeading
          eyebrow="Browse by category"
          title="Find your next pre-loved find"
          description="From phones and laptops to furniture and fashion — explore what the community is selling right now."
          action={
            <Link href="/categories" className={buttonClasses("outline", "sm")}>
              All categories <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          }
        />
        {categoryRail.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {categoryRail.map((category, index) => (
              <Reveal key={category.id} delay={index * 0.05} className="h-full">
                <Link
                  href={`/categories/${category.slug}`}
                  className="group card flex h-full items-center gap-3.5 p-4 transition hover:-translate-y-0.5 hover:border-brand-200"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 font-display text-lg font-semibold text-brand-700 transition group-hover:bg-brand-700 group-hover:text-white">
                    {category.name.charAt(0)}
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate font-semibold text-stone-900 group-hover:text-brand-800">{category.name}</h3>
                    <p className="text-xs text-stone-500">
                      {category.listingCount ?? 0} listing{category.listingCount === 1 ? "" : "s"}
                    </p>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white/60 px-6 py-10 text-center text-sm text-stone-600">
            Categories will appear here as soon as the marketplace is stocked. Check back soon!
          </div>
        )}
      </section>

      {/* --------------------------- Featured / latest ---------------------- */}
      <section className="bg-white py-16">
        <div className="container-page">
          <SectionHeading
            eyebrow={featured.length ? "Featured picks" : "Fresh on Bechedaw"}
            title={featured.length ? "Hand-picked by our team" : "Recently listed"}
            description="Real listings from approved sellers — prices and availability are live from the marketplace database."
            action={
              <Link href="/listings" className={buttonClasses("outline", "sm")}>
                View all listings <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            }
          />
          {latest.items.length > 0 ? (
            <div className={`grid gap-5 sm:grid-cols-2 lg:grid-cols-4 ${featured.length ? "lg:grid-cols-4" : ""}`}>
              {(featured.length ? featured : latest.items.slice(0, 4)).map((listing, index) => (
                <Reveal key={listing.id} delay={index * 0.06} className="h-full">
                  <ListingCard listing={listing} />
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-cream px-6 py-12 text-center">
              <p className="font-display text-xl font-semibold text-stone-800">No listings are live yet</p>
              <p className="mx-auto mt-2 max-w-md text-sm text-stone-600">
                Be the first to list something great. Create a seller account, get approved, and your item can be the first
                find on Bechedaw.
              </p>
              <Link href="/register?intent=sell" className={buttonClasses("primary", "md", "mt-5")}>
                Become a founding seller
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* ---------------------------- How it works -------------------------- */}
      <section className="container-page py-16">
        <SectionHeading
          eyebrow="How Bechedaw works"
          title="From browsing to reviewing in four simple steps"
          align="center"
        />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: "01",
              icon: UserPlus,
              title: "Create an account",
              text: "Sign up free as a buyer, or choose a seller account and apply for approval to start listing.",
            },
            {
              step: "02",
              icon: Search,
              title: "Browse or list",
              text: "Search and filter by category, price, condition and location — or list your own pre-owned items for review.",
            },
            {
              step: "03",
              icon: CreditCard,
              title: "Secure transaction",
              text: "Check out with your card on Stripe. The price comes straight from the listing, and payment is verified before the order is confirmed.",
            },
            {
              step: "04",
              icon: Truck,
              title: "Receive & review",
              text: "The seller ships your item, you confirm delivery in your dashboard, and then leave a review for the community.",
            },
          ].map((item, index) => (
            <Reveal key={item.step} delay={index * 0.07} className="h-full">
              <div className="card relative h-full overflow-hidden p-6">
                <span className="absolute top-5 right-5 font-display text-4xl font-semibold text-brand-100">{item.step}</span>
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-700 text-white">
                  <item.icon className="h-6 w-6" aria-hidden />
                </span>
                <h3 className="mt-5 font-display text-xl font-semibold text-stone-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">{item.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------------------------- Why Bechedaw -------------------------- */}
      <section className="bg-white py-16">
        <div className="container-page grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <p className="mb-2 text-xs font-semibold tracking-[0.18em] text-brand-700 uppercase">Why Bechedaw</p>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">
              A safer way to buy and sell second-hand
            </h2>
            <p className="mt-4 leading-relaxed text-stone-600">
              Bechedaw is built around community trust. Sellers are reviewed before they can list, every listing passes
              moderation, and buyers can see real reviews from completed orders.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/register?intent=sell" className={buttonClasses("primary", "md")}>
                <Store className="h-4 w-4" aria-hidden /> Start selling
              </Link>
              <Link href="/become-seller" className={buttonClasses("outline", "md")}>
                How seller approval works
              </Link>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { icon: BadgeCheck, title: "Verified sellers", text: "Business details and documents are checked privately by admins — never shown publicly." },
              { icon: ShieldCheck, title: "Moderated listings", text: "New and edited listings are reviewed before buyers can see them." },
              { icon: CreditCard, title: "Secure payments", text: "Stripe Checkout handles your card; Bechedaw verifies every payment directly with Stripe." },
              { icon: MessageSquareQuote, title: "Community reviews", text: "Only buyers with delivered, paid orders can review a purchase — one review per order." },
              { icon: Bot, title: "Bechedaw Assistant", text: "A Gemini-powered helper that searches live listings and never invents products." },
              { icon: Users, title: "Sellers can buy too", text: "One account for selling and shopping, with separate buyer and seller dashboards." },
            ].map((item, index) => (
              <Reveal key={item.title} delay={index * 0.05} className="h-full">
                <div className="h-full rounded-2xl border border-stone-200 bg-cream p-5">
                  <item.icon className="h-6 w-6 text-brand-700" aria-hidden />
                  <h3 className="mt-3 font-semibold text-stone-900">{item.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-stone-600">{item.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------ Popular ----------------------------- */}
      {popularItems.length > 0 ? (
        <section className="container-page py-16">
          <SectionHeading
            eyebrow="Popular right now"
            title="What the community is viewing"
            description="The most-viewed live listings on Bechedaw this week."
            action={
              <Link href="/listings?sort=popular" className={buttonClasses("outline", "sm")}>
                See popular listings <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            }
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {popularItems.map((listing, index) => (
              <Reveal key={listing.id} delay={index * 0.06} className="h-full">
                <ListingCard listing={listing} />
              </Reveal>
            ))}
          </div>
        </section>
      ) : null}

      {/* ------------------------- Real reviews only ------------------------ */}
      {reviews.length > 0 ? (
        <section className="bg-white py-16">
          <div className="container-page">
            <SectionHeading
              eyebrow="From the community"
              title="Recent reviews from verified buyers"
              description="Only buyers with a delivered, paid order can leave a review."
            />
            <div className="grid gap-5 md:grid-cols-3">
              {reviews.map((review, index) => (
                <Reveal key={review.id} delay={index * 0.07} className="h-full">
                <figure className="card flex h-full flex-col p-6">
                  <div className="flex items-center gap-1" aria-label={`${review.rating} out of 5 stars`}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-4 w-4 ${i < review.rating ? "fill-accent-400 text-accent-400" : "text-stone-300"}`}
                        aria-hidden
                      />
                    ))}
                  </div>
                  <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-stone-700">
                    &ldquo;{review.comment}&rdquo;
                  </blockquote>
                  <figcaption className="mt-5 border-t border-stone-100 pt-4 text-sm">
                    <span className="font-semibold text-stone-900">{review.reviewer?.name || "Bechedaw buyer"}</span>
                    {review.listing ? (
                      <span className="block text-xs text-stone-500">
                        Bought{" "}
                        <Link href={`/listings/${review.listing.id}`} className="text-brand-700 hover:underline">
                          {review.listing.title}
                        </Link>{" "}
                        · {timeAgo(review.createdAt)}
                      </span>
                    ) : null}
                  </figcaption>
                </figure>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* -------------------------------- CTA ------------------------------- */}
      <section className="container-page py-16">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-800 to-brand-950 px-6 py-12 text-white sm:px-12">
          <div aria-hidden className="pointer-events-none absolute -top-24 -right-16 h-72 w-72 rounded-full bg-accent-400/25 blur-3xl" />
          <div className="relative grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
            <div>
              <p className="text-xs font-semibold tracking-[0.18em] text-accent-300 uppercase">Declutter and earn</p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                Have something collecting dust? Give it a new home.
              </h2>
              <p className="mt-4 max-w-xl text-brand-50/80">
                Apply for a seller account, get approved by our team, and list your items for free. We&apos;ll take care of
                secure payments and order tracking.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
              <Link href="/register?intent=sell" className={buttonClasses("accent", "lg", "w-full")}>
                <Store className="h-5 w-5" aria-hidden /> Create a seller account
              </Link>
              <Link href="/listings" className={buttonClasses("outline", "lg", "w-full border-white/25 bg-white/10 text-white hover:bg-white/20 hover:border-white/40")}>
                Browse the marketplace
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
