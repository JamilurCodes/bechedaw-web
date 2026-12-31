"use client";

import Link from "next/link";
import { useEffect } from "react";
import { TriangleAlert } from "lucide-react";
import { buttonClasses } from "@/components/ui";

export default function GlobalRouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Log only the message/digest — never tokens or cookies.
    console.error(`[page error] ${error?.message || "unknown"}${error?.digest ? ` (${error.digest})` : ""}`);
  }, [error]);

  return (
    <div className="container-page flex flex-col items-center justify-center py-24 text-center">
      <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-700">
        <TriangleAlert className="h-8 w-8" aria-hidden />
      </span>
      <h1 className="font-display text-4xl font-semibold text-stone-900">Something went wrong</h1>
      <p className="mt-4 max-w-md text-stone-600">
        This section failed to load. Your session is unaffected — try again, or head back to a safe page.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className={buttonClasses("primary", "md")}>
          Try again
        </button>
        <Link href="/" className={buttonClasses("outline", "md")}>
          Back to home
        </Link>
      </div>
    </div>
  );
}
