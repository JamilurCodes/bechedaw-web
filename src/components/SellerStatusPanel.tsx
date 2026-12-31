"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Clock, FileText, RefreshCw, XCircle } from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { SellerApplication } from "@/lib/types";
import { buttonClasses, Button, CardLoader, ErrorAlert, StatusBadge } from "./ui";

export default function SellerStatusPanel({
  businessName,
  businessDescription,
}: {
  businessName?: string;
  businessDescription?: string;
}) {
  const [application, setApplication] = useState<SellerApplication | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ application: SellerApplication | null }>("/seller-applications/me", {
        auth: "required",
      });
      setApplication(data.application);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load your seller application.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  if (loading) {
    return (
      <div className="card p-6">
        <CardLoader rows={4} />
      </div>
    );
  }

  const status = application?.status || "pending";
  const pending = status === "pending";
  const rejected = status === "rejected";
  const approved = status === "approved";

  return (
    <div className="space-y-5">
      {error ? <ErrorAlert message={error} /> : null}

      <section className="card overflow-hidden">
        <div
          className={`flex flex-col gap-4 p-6 sm:flex-row sm:items-start sm:justify-between ${
            approved ? "bg-emerald-50/60" : rejected ? "bg-rose-50/60" : "bg-amber-50/60"
          }`}
        >
          <div className="flex items-start gap-4">
            <span
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                approved
                  ? "bg-emerald-100 text-emerald-700"
                  : rejected
                    ? "bg-rose-100 text-rose-700"
                    : "bg-amber-100 text-amber-700"
              }`}
            >
              {approved ? (
                <BadgeCheck className="h-6 w-6" aria-hidden />
              ) : rejected ? (
                <XCircle className="h-6 w-6" aria-hidden />
              ) : (
                <Clock className="h-6 w-6" aria-hidden />
              )}
            </span>
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] text-stone-500 uppercase">Seller application</p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-stone-900">
                {approved
                  ? "You're approved to sell"
                  : rejected
                    ? "Your application wasn't approved"
                    : "Your application is pending review"}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-stone-600">
                {approved
                  ? "Your seller tools are unlocked. Create your first listing from the seller dashboard — new listings are reviewed before they go live."
                  : rejected
                    ? "You can review the reason below. After updating your details you may submit a new application."
                    : "An administrator is reviewing your business details and verification document. This usually takes 1–2 business days. You can keep shopping while you wait."}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <StatusBadge status={status} />
            <Button variant="ghost" size="sm" onClick={() => void load()} loading={loading}>
              <RefreshCw className="h-4 w-4" aria-hidden /> Refresh
            </Button>
          </div>
        </div>

        <div className="p-6">
          {application ? (
            <>
              {rejected && application.reviewNote ? (
                <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">
                  <p className="font-semibold">Reason from the reviewer</p>
                  <p className="mt-1 leading-relaxed">{application.reviewNote}</p>
                </div>
              ) : null}
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium tracking-wide text-stone-500 uppercase">Business name</dt>
                  <dd className="mt-1 font-semibold text-stone-900">{application.businessName}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium tracking-wide text-stone-500 uppercase">Reference</dt>
                  <dd className="mt-1 font-mono text-xs text-stone-700">{application.id}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium tracking-wide text-stone-500 uppercase">Business description</dt>
                  <dd className="mt-1 leading-relaxed text-stone-700">{application.businessDescription}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium tracking-wide text-stone-500 uppercase">Submitted</dt>
                  <dd className="mt-1 text-stone-800">{formatDateTime(application.createdAt)}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium tracking-wide text-stone-500 uppercase">Verification document</dt>
                  <dd className="mt-1 flex items-center gap-1.5 text-stone-800">
                    <FileText className="h-4 w-4 text-stone-400" aria-hidden />
                    {application.document?.name || "Uploaded"} — visible only to admins
                  </dd>
                </div>
                {application.reviewedAt ? (
                  <div>
                    <dt className="text-xs font-medium tracking-wide text-stone-500 uppercase">Reviewed</dt>
                    <dd className="mt-1 text-stone-800">{formatDateTime(application.reviewedAt)}</dd>
                  </div>
                ) : null}
              </dl>
            </>
          ) : (
            <p className="text-sm text-stone-600">
              No application details were found for this account. If you believe this is a mistake, please contact
              support.
            </p>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            {approved ? (
              <Link href="/dashboard/seller" className={buttonClasses("primary", "md")}>
                Open seller dashboard
              </Link>
            ) : null}
            {pending ? (
              <>
                <Link href="/listings" className={buttonClasses("primary", "md")}>
                  Browse listings while you wait
                </Link>
                <Link href="/dashboard/user" className={buttonClasses("outline", "md")}>
                  Back to my dashboard
                </Link>
              </>
            ) : null}
            {rejected ? (
              <>
                <Link href="/become-seller" className={buttonClasses("primary", "md")}>
                  Submit a new application
                </Link>
                <Link href="/contact" className={buttonClasses("outline", "md")}>
                  Contact support
                </Link>
              </>
            ) : null}
          </div>
        </div>
      </section>

      {businessName ? (
        <section className="card p-5">
          <h3 className="font-display text-lg font-semibold text-stone-900">Account business profile</h3>
          <p className="mt-1 text-sm text-stone-600">
            <strong className="text-stone-800">{businessName}</strong>
            {businessDescription ? ` — ${businessDescription}` : ""}
          </p>
        </section>
      ) : null}
    </div>
  );
}
