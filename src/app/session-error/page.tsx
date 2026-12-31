import type { Metadata } from "next";
import Link from "next/link";
import { RefreshCw, WifiOff } from "lucide-react";
import { buttonClasses } from "@/components/ui";
import { safeNextPath } from "@/lib/navigation";

export const metadata: Metadata = {
  title: "Session check failed",
  robots: { index: false, follow: false },
};

export default async function SessionErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const retryHref = safeNextPath(next, "/dashboard");

  return (
    <div className="container-page flex flex-col items-center justify-center py-24 text-center">
      <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
        <WifiOff className="h-8 w-8" aria-hidden />
      </span>
      <p className="text-sm font-semibold tracking-[0.18em] text-amber-700 uppercase">Temporary problem</p>
      <h1 className="mt-3 max-w-2xl font-display text-4xl font-semibold text-stone-900">
        We couldn&apos;t confirm your session right now
      </h1>
      <p className="mt-4 max-w-lg text-stone-600">
        The sign-in service is temporarily unreachable, so we stopped before showing this private page. You have{" "}
        <strong>not</strong> been signed out — your session is untouched. Please try again in a moment.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href={retryHref} className={buttonClasses("primary", "md")}>
          <RefreshCw className="h-4 w-4" aria-hidden /> Try again
        </Link>
        <Link href="/" className={buttonClasses("outline", "md")}>
          Back to home
        </Link>
      </div>
    </div>
  );
}
