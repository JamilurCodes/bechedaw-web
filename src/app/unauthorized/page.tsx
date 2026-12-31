import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { buttonClasses } from "@/components/ui";

export const metadata: Metadata = {
  title: "Access restricted",
  robots: { index: false, follow: false },
};

export default async function UnauthorizedPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const { reason } = await searchParams;
  const banned = reason === "banned";

  return (
    <div className="container-page flex flex-col items-center justify-center py-24 text-center">
      <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
        <ShieldAlert className="h-8 w-8" aria-hidden />
      </span>
      <p className="text-sm font-semibold tracking-[0.18em] text-amber-700 uppercase">
        {banned ? "Account suspended" : "403 — Access restricted"}
      </p>
      <h1 className="mt-3 max-w-2xl font-display text-4xl font-semibold text-stone-900 sm:text-5xl">
        {banned ? "Your account has been suspended" : "This area isn't available for your account"}
      </h1>
      <p className="mt-4 max-w-lg text-stone-600">
        {banned
          ? "An administrator has suspended this account, so marketplace actions are disabled. If you believe this is a mistake, please contact Bechedaw support."
          : "Your account doesn't have permission to open this dashboard. Head back to your own dashboard or browse the marketplace instead."}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {!banned ? (
          <Link href="/dashboard" className={buttonClasses("primary", "md")}>
            Go to my dashboard
          </Link>
        ) : null}
        <Link href="/listings" className={buttonClasses("outline", "md")}>
          Browse listings
        </Link>
        <Link href="/contact" className={buttonClasses("ghost", "md")}>
          Contact support
        </Link>
      </div>
    </div>
  );
}
