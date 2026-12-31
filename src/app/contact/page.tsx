import type { Metadata } from "next";
import { Clock, Mail, MapPin, MessageCircleQuestion, ShieldAlert } from "lucide-react";
import ContactForm from "@/components/ContactForm";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with the Bechedaw.com support team for help with orders, payments, selling or your account.",
};

const faqs = [
  {
    q: "How do I know a payment went through?",
    a: "After paying on Stripe you return to Bechedaw, which verifies the payment directly with Stripe. Your order moves to Confirmed only after that check succeeds.",
  },
  {
    q: "When can I review a purchase?",
    a: "Once the seller has shipped and you mark the order as delivered, a review form appears on the order page. Each delivered order can be reviewed once.",
  },
  {
    q: "How long does seller approval take?",
    a: "Applications are reviewed by an administrator, usually within a couple of business days. You can track the status from your seller dashboard.",
  },
  {
    q: "My account was suspended — what now?",
    a: "Suspended accounts can't sign in. Email support from the address linked to the account and our team will review the decision.",
  },
];

export default function ContactPage() {
  return (
    <div className="container-page py-12">
      <header className="mb-10 max-w-2xl">
        <p className="mb-2 text-xs font-semibold tracking-[0.18em] text-brand-700 uppercase">Contact</p>
        <h1 className="font-display text-4xl font-semibold tracking-tight text-stone-900">We&apos;re here to help</h1>
        <p className="mt-3 text-stone-600">
          Questions about an order, a seller application or how Bechedaw works? Reach the support team using the details
          below or send us a message.
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="space-y-4">
          <div className="card p-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <Mail className="h-5 w-5" aria-hidden />
            </span>
            <h2 className="mt-3 font-semibold text-stone-900">Email support</h2>
            <p className="mt-1 text-sm text-stone-600">
              <a href="mailto:support@bechedaw.com" className="link-underline font-medium text-brand-800">
                support@bechedaw.com
              </a>
              <br />
              We reply within one business day.
            </p>
          </div>
          <div className="card p-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <Clock className="h-5 w-5" aria-hidden />
            </span>
            <h2 className="mt-3 font-semibold text-stone-900">Support hours</h2>
            <p className="mt-1 text-sm text-stone-600">Saturday – Thursday · 9:00 – 18:00 (GMT+6)</p>
          </div>
          <div className="card p-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <MapPin className="h-5 w-5" aria-hidden />
            </span>
            <h2 className="mt-3 font-semibold text-stone-900">Where we operate</h2>
            <p className="mt-1 text-sm text-stone-600">
              Bechedaw.com is a community marketplace serving buyers and sellers across Bangladesh, with local pickup
              and nationwide delivery arranged between buyer and seller.
            </p>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
            <p className="flex items-center gap-2 font-semibold">
              <ShieldAlert className="h-4 w-4" aria-hidden /> Report fraud or unsafe listings
            </p>
            <p className="mt-2 leading-relaxed">
              Never send money outside Bechedaw checkout. If someone asks you to pay by direct transfer or a listing
              looks suspicious, report it from the listing page or email us with the link.
            </p>
          </div>
        </div>

        <div>
          <ContactForm />
          <section className="mt-8">
            <h2 className="flex items-center gap-2 font-display text-2xl font-semibold text-stone-900">
              <MessageCircleQuestion className="h-6 w-6 text-brand-700" aria-hidden /> Frequently asked questions
            </h2>
            <dl className="mt-4 space-y-3">
              {faqs.map((faq) => (
                <div key={faq.q} className="card p-5">
                  <dt className="font-semibold text-stone-900">{faq.q}</dt>
                  <dd className="mt-1.5 text-sm leading-relaxed text-stone-600">{faq.a}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
