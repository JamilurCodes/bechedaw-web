import type { Metadata } from "next";
import Link from "next/link";
import { FileText, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms & safety",
  description: "The rules for buying and selling on Bechedaw.com, including payments, seller approvals, reviews and prohibited items.",
};

const sections = [
  {
    title: "1. Using Bechedaw.com",
    body: [
      "Bechedaw.com is a community marketplace that lets registered members list, discover and buy pre-owned goods. By creating an account or using the marketplace you agree to these terms.",
      "You must provide accurate account information and keep your sign-in credentials private. You are responsible for activity that happens under your account.",
    ],
  },
  {
    title: "2. Buying and payments",
    body: [
      "Prices, currencies and availability are set by sellers and stored on each listing. The amount you pay is taken from the listing in our database at checkout — never from numbers typed into the browser.",
      "Payments are processed by Stripe Checkout. Bechedaw does not store your card details. An order becomes Confirmed only after Bechedaw retrieves the Checkout Session from Stripe and verifies the payment, amount, currency and parties.",
      "Never send money outside Bechedaw checkout. Payments made outside the platform are not protected and cannot be verified or refunded by Bechedaw.",
    ],
  },
  {
    title: "3. Selling on Bechedaw",
    body: [
      "Any member can apply for a seller account. Applications include business details and a private verification document, which is reviewed only by administrators and is never shown publicly.",
      "Seller accounts start as pending. Until an application is approved you can shop as a buyer but cannot publish listings or process sales. Applications may be approved or rejected, and rejected applicants may contact support.",
      "New and edited listings are reviewed by moderators before they appear publicly. Listings that are inaccurate, misleading, prohibited or duplicate may be rejected or removed.",
    ],
  },
  {
    title: "4. Shipping, delivery and reviews",
    body: [
      "Sellers must ship promptly once an order is confirmed and paid, and mark it as shipped so the buyer can track it. Buyers should confirm delivery only after receiving and inspecting the item.",
      "Only the buyer of a delivered, paid order may leave one review per order. Reviews must reflect a genuine experience. Bechedaw may remove reviews that are abusive, fraudulent or contain personal information.",
    ],
  },
  {
    title: "5. Cancellations, refunds and disputes",
    body: [
      "Buyers may cancel an order while it is still awaiting payment. Once an order is paid it moves to Confirmed and cancelling is no longer available.",
      "If a paid order cannot be fulfilled — for example because the listing was no longer available — Bechedaw refunds the payment automatically through Stripe. Administrators may also issue refunds for eligible orders after review. Refunds return to the original payment method.",
    ],
  },
  {
    title: "6. Prohibited items and behaviour",
    body: [
      "The following are not allowed: stolen goods, counterfeit products, weapons, drugs, alcohol and tobacco, prescription medicines, adult content, live animals, personal data, stolen accounts or anything illegal under applicable law.",
      "Do not harass other members, attempt to move transactions off-platform, manipulate reviews or interfere with the operation or security of the marketplace.",
    ],
  },
  {
    title: "7. Account suspension",
    body: [
      "We may suspend or ban accounts that break these rules or create risk for other members. Suspended accounts cannot sign in or transact. If you believe a suspension was a mistake, contact support@bechedaw.com.",
    ],
  },
  {
    title: "8. Limit of responsibility",
    body: [
      "Bechedaw provides the marketplace and payment verification service. Sellers are responsible for the accuracy of their listings and for shipping items as described. Bechedaw's role is to provide the platform, moderate listings and handle card payments securely through Stripe.",
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="container-page py-12">
      <header className="mb-10 max-w-3xl">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
          <FileText className="h-6 w-6" aria-hidden />
        </span>
        <p className="mt-4 text-xs font-semibold tracking-[0.18em] text-brand-700 uppercase">Terms &amp; marketplace rules</p>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-stone-900">Bechedaw.com Terms of Use</h1>
        <p className="mt-3 text-stone-600">
          Clear rules keep the community safe. These terms explain how buying, selling, payments, reviews and
          suspensions work on Bechedaw.com.
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[1fr_280px] lg:items-start">
        <div className="space-y-5">
          {sections.map((section) => (
            <section key={section.title} className="card p-6 sm:p-7">
              <h2 className="font-display text-xl font-semibold text-stone-900">{section.title}</h2>
              {section.body.map((paragraph) => (
                <p key={paragraph} className="mt-3 text-sm leading-relaxed text-stone-700">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
          <p className="text-xs text-stone-500">Last updated: December 2026</p>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="rounded-2xl border border-brand-200 bg-brand-50 p-5 text-sm text-brand-900">
            <p className="flex items-center gap-2 font-semibold">
              <ShieldCheck className="h-4 w-4" aria-hidden /> Safety essentials
            </p>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-brand-900/85">
              <li>Pay only through Bechedaw checkout.</li>
              <li>Inspect items before confirming delivery.</li>
              <li>Keep conversations respectful.</li>
              <li>Report suspicious listings or messages.</li>
            </ul>
            <Link href="/contact" className="mt-4 inline-flex text-sm font-semibold text-brand-800 underline">
              Contact support
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
