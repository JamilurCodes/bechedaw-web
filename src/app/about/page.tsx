import type { Metadata } from "next";
import Link from "next/link";
import {
  BadgeCheck,
  Bot,
  CreditCard,
  HeartHandshake,
  Leaf,
  MessageSquareQuote,
  ShieldCheck,
  Store,
  UserPlus,
  Users,
} from "lucide-react";
import { buttonClasses, SectionHeading } from "@/components/ui";

export const metadata: Metadata = {
  title: "About us",
  description:
    "Bechedaw.com is a community buy-and-sell marketplace for pre-owned goods — moderated listings, verified sellers and secure card payments.",
};

const values = [
  {
    icon: BadgeCheck,
    title: "Verified sellers",
    text: "Sellers apply with business details and a private verification document. Admins review every application before selling tools unlock.",
  },
  {
    icon: ShieldCheck,
    title: "Moderated listings",
    text: "New and edited listings enter a moderation queue. Only approved, available listings appear in search, categories and the AI assistant.",
  },
  {
    icon: CreditCard,
    title: "Secure payments",
    text: "Card payments run through Stripe Checkout. Bechedaw never sees your card number and verifies every payment directly with Stripe.",
  },
  {
    icon: MessageSquareQuote,
    title: "Real community reviews",
    text: "Only buyers with a delivered, paid order can leave a review — one review per order, shown on the listing and seller profile.",
  },
  {
    icon: Bot,
    title: "Helpful AI assistant",
    text: "Bechedaw Assistant turns plain-language requests into searches over live listings. If nothing matches, it says so instead of inventing products.",
  },
  {
    icon: Leaf,
    title: "Less waste, more value",
    text: "Every pre-owned item that finds a second owner keeps useful things in circulation and out of landfill.",
  },
];

const steps = [
  { icon: UserPlus, title: "Create your account", text: "Sign up as a buyer in seconds, or choose a seller account and complete the approval steps." },
  { icon: Store, title: "Browse or list", text: "Shop approved listings by category, price, condition and location — or list your own items for review." },
  { icon: CreditCard, title: "Pay securely", text: "Check out on Stripe. Your order is only confirmed after Bechedaw verifies the payment with Stripe." },
  { icon: HeartHandshake, title: "Receive and review", text: "Track shipping, confirm delivery in your dashboard and share an honest review with the community." },
];

export default function AboutPage() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-stone-200/70 bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 text-white">
        <div aria-hidden className="pointer-events-none absolute -top-24 -right-20 h-80 w-80 rounded-full bg-accent-400/20 blur-3xl" />
        <div className="container-page relative py-16 sm:py-20">
          <p className="text-xs font-semibold tracking-[0.18em] text-accent-300 uppercase">About Bechedaw.com</p>
          <h1 className="mt-3 max-w-3xl font-display text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">
            A trusted community marketplace for pre-owned goods
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-brand-50/85 sm:text-lg">
            Bechedaw.com connects people who have quality things they no longer need with people looking for them. We
            focus on the details that make second-hand shopping feel safe: real seller checks, moderated listings,
            verified card payments and reviews from genuine buyers.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/listings" className={buttonClasses("accent", "lg")}>
              Explore listings
            </Link>
            <Link href="/become-seller" className={buttonClasses("outline", "lg", "border-white/25 bg-white/10 text-white hover:border-white/40 hover:bg-white/20")}>
              Sell on Bechedaw
            </Link>
          </div>
        </div>
      </section>

      <section className="container-page py-16">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <div>
            <p className="mb-2 text-xs font-semibold tracking-[0.18em] text-brand-700 uppercase">Our mission</p>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">
              Good things deserve a second owner
            </h2>
          </div>
          <div className="space-y-4 text-base leading-relaxed text-stone-700">
            <p>
              Classifieds are useful, but they put all the risk on strangers. Bechedaw is built differently: sellers are
              reviewed before they can list, every listing is checked by a moderator, and payments are processed through
              Stripe so buyers and sellers don&apos;t have to exchange card details or cash.
            </p>
            <p>
              We believe a marketplace should feel like a neighbourhood — with clear rules, real accountability and a
              little help when you&apos;re not sure what to search for. That&apos;s why we built Bechedaw Assistant on top of
              the live catalogue, so recommendations always point to real items from real sellers.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="container-page">
          <SectionHeading
            eyebrow="What makes us different"
            title="Built around trust and community"
            description="Six principles shape every feature on Bechedaw.com."
            align="center"
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {values.map((value) => (
              <div key={value.title} className="rounded-2xl border border-stone-200 bg-cream p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-700 text-white">
                  <value.icon className="h-5 w-5" aria-hidden />
                </span>
                <h3 className="mt-4 font-display text-xl font-semibold text-stone-900">{value.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">{value.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-16">
        <SectionHeading eyebrow="How it works" title="Four steps from clutter to community" align="center" />
        <ol className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <li key={step.title} className="card relative p-6">
              <span className="absolute top-5 right-5 font-display text-4xl font-semibold text-brand-100">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <step.icon className="h-5 w-5" aria-hidden />
              </span>
              <h3 className="mt-4 font-display text-lg font-semibold text-stone-900">{step.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-stone-600">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="container-page pb-16">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-800 to-brand-950 px-6 py-12 text-center text-white sm:px-12">
          <div aria-hidden className="pointer-events-none absolute -top-20 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-accent-400/25 blur-3xl" />
          <Users className="mx-auto h-10 w-10 text-accent-300" aria-hidden />
          <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Join the Bechedaw community</h2>
          <p className="mx-auto mt-3 max-w-xl text-brand-50/80">
            Whether you&apos;re clearing out a room or hunting for a bargain, there&apos;s a place for you here.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/register" className={buttonClasses("accent", "lg")}>
              Create a free account
            </Link>
            <Link href="/contact" className={buttonClasses("outline", "lg", "border-white/25 bg-white/10 text-white hover:border-white/40 hover:bg-white/20")}>
              Talk to us
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
