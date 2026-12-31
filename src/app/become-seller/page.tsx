import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BadgeCheck, Banknote, ClipboardCheck, FileLock2, MessagesSquare, Rocket, ShieldCheck } from "lucide-react";
import SellerApplicationForm from "@/components/SellerApplicationForm";
import { dashboardHomeFor, requireUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Become a seller",
  description: "Apply for a Bechedaw seller account — get approved, list your pre-owned goods and get paid securely through Stripe.",
};

const benefits = [
  { icon: Banknote, title: "Reach local buyers", text: "Your approved listings appear in search, categories and Bechedaw Assistant." },
  { icon: ShieldCheck, title: "Secure card payments", text: "Buyers pay through Stripe Checkout; you never handle card details." },
  { icon: ClipboardCheck, title: "Guided order flow", text: "Mark paid orders as shipped from your dashboard and keep order history in one place." },
];

const steps = [
  { icon: FileLock2, title: "Submit your details", text: "Add your business name, a short description and one verification document (PDF or image)." },
  { icon: MessagesSquare, title: "Admin review", text: "An administrator reviews your application. You can track the status here or in your dashboard." },
  { icon: Rocket, title: "Start listing", text: "Once approved, create listings from your seller dashboard. New listings go live after moderation." },
];

export default async function BecomeSellerPage() {
  const user = await requireUser("/become-seller");
  if (user.role === "admin") redirect("/dashboard/admin");
  if (user.role === "seller") redirect(dashboardHomeFor(user));

  return (
    <div className="container-page py-10">
      <header className="mb-10 max-w-3xl">
        <p className="mb-2 text-xs font-semibold tracking-[0.18em] text-brand-700 uppercase">Sell on Bechedaw</p>
        <h1 className="font-display text-4xl font-semibold tracking-tight text-stone-900 sm:text-5xl">
          Turn things you no longer need into cash
        </h1>
        <p className="mt-4 text-base leading-relaxed text-stone-600">
          Seller accounts are approved by our team to keep the marketplace trustworthy. Submit the form below and
          we&apos;ll review your application — usually within 1–2 business days.
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[1fr_340px] lg:items-start">
        <div>
          <SellerApplicationForm defaultName={user.name} />
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24">
          <div className="card p-5">
            <h2 className="font-display text-lg font-semibold text-stone-900">How approval works</h2>
            <ol className="mt-4 space-y-4">
              {steps.map((step, index) => (
                <li key={step.title} className="flex gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                    <step.icon className="h-4 w-4" aria-hidden />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-stone-900">
                      {index + 1}. {step.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-stone-600">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-2xl border border-brand-200 bg-brand-50 p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-brand-900">
              <BadgeCheck className="h-4 w-4" aria-hidden /> Why sellers choose Bechedaw
            </h2>
            <ul className="mt-3 space-y-3">
              {benefits.map((benefit) => (
                <li key={benefit.title} className="flex gap-2.5 text-sm text-brand-900/85">
                  <benefit.icon className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden />
                  <span>
                    <span className="font-semibold">{benefit.title}.</span> {benefit.text}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <p className="rounded-2xl bg-cream px-4 py-3 text-xs leading-relaxed text-stone-600">
            <ShieldCheck className="mr-1 inline h-3.5 w-3.5 text-brand-700" aria-hidden />
            Your verification document is stored privately outside the public web root and is only ever streamed to
            authenticated administrators.
          </p>
        </aside>
      </div>
    </div>
  );
}
