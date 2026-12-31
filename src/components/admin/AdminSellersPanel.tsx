"use client";

import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, Check, Download, FileText, RefreshCw, Search, Store, X } from "lucide-react";
import { ApiError, apiDownload, apiFetch } from "@/lib/api";
import { formatDate, formatDateTime } from "@/lib/format";
import type { PageMeta, SellerApplication, User } from "@/lib/types";
import Modal from "../Modal";
import { Button, EmptyState, ErrorAlert, Input, StatusBadge } from "../ui";
import { useToast } from "../toast";

const EMPTY_META: PageMeta = { page: 1, pageSize: 15, total: 0, totalPages: 0, hasPrev: false, hasNext: false };

type ApplicationsResponse = {
  items: SellerApplication[];
  counts: { pending: number; approved: number; rejected: number };
  meta: PageMeta;
};
type SellersResponse = {
  items: User[];
  counts: { pending: number; approved: number; rejected: number; unspecified: number };
  meta: PageMeta;
};

type PendingAction =
  | { kind: "approve-application"; app: SellerApplication }
  | { kind: "reject-application"; app: SellerApplication }
  | { kind: "approve-seller"; user: User }
  | { kind: "reject-seller"; user: User };

export default function AdminSellersPanel({ initialTab = "applications" }: { initialTab?: "applications" | "sellers" }) {
  const toast = useToast();
  const [tab, setTab] = useState<"applications" | "sellers">(initialTab);

  const [appStatus, setAppStatus] = useState("");
  const [apps, setApps] = useState<SellerApplication[]>([]);
  const [appCounts, setAppCounts] = useState({ pending: 0, approved: 0, rejected: 0 });
  const [appMeta, setAppMeta] = useState<PageMeta>(EMPTY_META);
  const [appPage, setAppPage] = useState(1);
  const [appsLoading, setAppsLoading] = useState(true);

  const [sellerStatus, setSellerStatus] = useState("");
  const [sellers, setSellers] = useState<User[]>([]);
  const [sellerCounts, setSellerCounts] = useState({ pending: 0, approved: 0, rejected: 0, unspecified: 0 });
  const [sellerMeta, setSellerMeta] = useState<PageMeta>(EMPTY_META);
  const [sellerPage, setSellerPage] = useState(1);
  const [sellersLoading, setSellersLoading] = useState(true);

  const [q, setQ] = useState("");
  const [appliedQ, setAppliedQ] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const [action, setAction] = useState<PendingAction | null>(null);
  const [note, setNote] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAppliedQ((current) => {
        const next = q.trim();
        if (next !== current) {
          setAppPage(1);
          setSellerPage(1);
        }
        return next;
      });
    }, 450);
    return () => window.clearTimeout(timer);
  }, [q]);

  const loadApps = useCallback(async () => {
    setAppsLoading(true);
    setError(null);
    try {
      const data = await apiFetch<ApplicationsResponse>("/admin/seller-applications", {
        auth: "required",
        query: { status: appStatus || undefined, q: appliedQ || undefined, page: appPage, limit: 10 },
      });
      setApps(Array.isArray(data.items) ? data.items : []);
      setAppCounts(data.counts || { pending: 0, approved: 0, rejected: 0 });
      setAppMeta(data.meta || EMPTY_META);
    } catch (err) {
      setApps([]);
      setError(err instanceof ApiError ? err.message : "Could not load seller applications.");
    } finally {
      setAppsLoading(false);
    }
  }, [appPage, appStatus, appliedQ]);

  const loadSellers = useCallback(async () => {
    setSellersLoading(true);
    setError(null);
    try {
      const data = await apiFetch<SellersResponse>("/admin/sellers", {
        auth: "required",
        query: { sellerStatus: sellerStatus || undefined, q: appliedQ || undefined, page: sellerPage, limit: 10 },
      });
      setSellers(Array.isArray(data.items) ? data.items : []);
      setSellerCounts(data.counts || { pending: 0, approved: 0, rejected: 0, unspecified: 0 });
      setSellerMeta(data.meta || EMPTY_META);
    } catch (err) {
      setSellers([]);
      setError(err instanceof ApiError ? err.message : "Could not load seller accounts.");
    } finally {
      setSellersLoading(false);
    }
  }, [appliedQ, sellerPage, sellerStatus]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadApps(), 0);
    return () => window.clearTimeout(timer);
  }, [loadApps, reloadKey]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadSellers(), 0);
    return () => window.clearTimeout(timer);
  }, [loadSellers, reloadKey]);

  async function downloadDocument(app: SellerApplication) {
    setDownloadingId(app.id);
    try {
      await apiDownload(`/admin/seller-applications/${app.id}/document`, app.document?.name || `application-${app.id}`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not download the document.");
    } finally {
      setDownloadingId(null);
    }
  }

  function openAction(next: PendingAction) {
    setAction(next);
    setNote("");
    setActionError(null);
  }

  async function submitAction() {
    if (!action) return;
    const rejecting = action.kind === "reject-application" || action.kind === "reject-seller";
    if (rejecting && note.trim().length < 3) {
      setActionError("Please provide a short reason (at least 3 characters) so the applicant knows what to fix.");
      return;
    }
    setActionBusy(true);
    setActionError(null);
    try {
      if (action.kind === "approve-application" || action.kind === "reject-application") {
        const verb = action.kind === "approve-application" ? "approve" : "reject";
        await apiFetch(`/admin/seller-applications/${action.app.id}/${verb}`, {
          method: "POST",
          auth: "required",
          body: { note: note.trim() },
        });
        toast.success(
          action.kind === "approve-application"
            ? `${action.app.businessName} is now an approved seller.`
            : `The application from ${action.app.businessName} was rejected.`,
          action.kind === "approve-application" ? "Application approved" : "Application rejected",
        );
      } else {
        const verb = action.kind === "approve-seller" ? "approve" : "reject";
        await apiFetch(`/admin/sellers/${action.user.id}/${verb}`, {
          method: "POST",
          auth: "required",
          body: { note: note.trim() },
        });
        toast.success(
          action.kind === "approve-seller"
            ? `${action.user.name || action.user.email} can now sell.`
            : `${action.user.name || action.user.email} was not approved.`,
          action.kind === "approve-seller" ? "Seller approved" : "Seller rejected",
        );
      }
      setAction(null);
      setNote("");
      setReloadKey((key) => key + 1);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "That action could not be completed. Please retry.");
    } finally {
      setActionBusy(false);
    }
  }

  const pendingTotal = appCounts.pending + sellerCounts.pending;

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => {
              setTab("applications");
              setError(null);
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
              tab === "applications" ? "bg-brand-700 text-white" : "text-stone-700 hover:bg-stone-100"
            }`}
          >
            <FileText className="h-4 w-4" aria-hidden /> Applications
            <span
              className={`rounded-full px-1.5 text-xs font-bold ${
                tab === "applications" ? "bg-white/20 text-white" : "bg-amber-100 text-amber-800"
              }`}
            >
              {appCounts.pending} pending
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("sellers");
              setError(null);
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
              tab === "sellers" ? "bg-brand-700 text-white" : "text-stone-700 hover:bg-stone-100"
            }`}
          >
            <Store className="h-4 w-4" aria-hidden /> Seller accounts
            <span
              className={`rounded-full px-1.5 text-xs font-bold ${
                tab === "sellers" ? "bg-white/20 text-white" : "bg-amber-100 text-amber-800"
              }`}
            >
              {sellerCounts.pending} pending
            </span>
          </button>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative w-56">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" aria-hidden />
            <Input
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Search business or name"
              aria-label="Search sellers"
              className="pl-9"
              maxLength={100}
            />
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setReloadKey((key) => key + 1)}
            loading={tab === "applications" ? appsLoading : sellersLoading}
          >
            <RefreshCw className="h-4 w-4" aria-hidden /> Refresh
          </Button>
        </div>
      </div>

      {pendingTotal > 0 ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
          <strong>{pendingTotal}</strong> seller approval{pendingTotal === 1 ? " is" : "s are"} waiting for a decision.
        </p>
      ) : null}

      <ErrorAlert message={error} />

      {tab === "applications" ? (
        <>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ["", "All", appCounts.pending + appCounts.approved + appCounts.rejected],
                ["pending", "Pending", appCounts.pending],
                ["approved", "Approved", appCounts.approved],
                ["rejected", "Rejected", appCounts.rejected],
              ] as Array<[string, string, number]>
            ).map(([value, label, count]) => (
              <button
                key={value || "all"}
                type="button"
                onClick={() => {
                  setAppStatus(value);
                  setAppPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  appStatus === value ? "bg-stone-900 text-white" : "bg-white text-stone-700 ring-1 ring-stone-200 hover:bg-stone-50"
                }`}
              >
                {label} <span className="ml-0.5 opacity-70">({count})</span>
              </button>
            ))}
          </div>

          {appsLoading && apps.length === 0 ? (
            <div className="card space-y-3 p-5" aria-hidden>
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="h-28 animate-pulse rounded-xl bg-stone-100" />
              ))}
            </div>
          ) : apps.length === 0 ? (
            <EmptyState
              icon={<BadgeCheck className="h-6 w-6" aria-hidden />}
              title="No seller applications here"
              description="New applications from buyers who want to sell will appear in this list."
            />
          ) : (
            <div className={`space-y-4 ${appsLoading ? "opacity-60" : ""}`}>
              {apps.map((app) => (
                <article key={app.id} className="card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-xl font-semibold text-stone-900">{app.businessName}</h2>
                        <StatusBadge status={app.status} />
                      </div>
                      <p className="mt-1 text-sm text-stone-600">
                        {app.applicant ? (
                          <>
                            <strong className="text-stone-800">{app.applicant.name}</strong> · {app.applicant.email}
                            {app.applicant.isBanned ? " · account banned" : ""}
                          </>
                        ) : (
                          "Applicant account no longer available"
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-stone-500">
                        Submitted {formatDateTime(app.createdAt)}
                        {app.reviewedAt ? ` · reviewed ${formatDateTime(app.reviewedAt)}` : ""}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {app.document ? (
                        <Button
                          variant="outline"
                          size="sm"
                          loading={downloadingId === app.id}
                          onClick={() => void downloadDocument(app)}
                        >
                          <Download className="h-4 w-4" aria-hidden /> Document
                        </Button>
                      ) : null}
                      {app.status === "pending" ? (
                        <>
                          <Button variant="primary" size="sm" onClick={() => openAction({ kind: "approve-application", app })}>
                            <Check className="h-4 w-4" aria-hidden /> Approve
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-rose-700 hover:border-rose-200 hover:bg-rose-50"
                            onClick={() => openAction({ kind: "reject-application", app })}
                          >
                            <X className="h-4 w-4" aria-hidden /> Reject
                          </Button>
                        </>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-4 grid gap-4 border-t border-stone-100 pt-4 text-sm lg:grid-cols-[1.4fr_0.6fr]">
                    <div>
                      <p className="text-xs font-medium tracking-wide text-stone-500 uppercase">Business description</p>
                      <p className="mt-1 leading-relaxed text-stone-700">{app.businessDescription}</p>
                    </div>
                    <div className="space-y-2">
                      <div>
                        <p className="text-xs font-medium tracking-wide text-stone-500 uppercase">Verification document</p>
                        <p className="mt-1 flex items-center gap-1.5 text-stone-800">
                          <FileText className="h-4 w-4 text-stone-400" aria-hidden />
                          {app.document ? `${app.document.name} (${Math.max(1, Math.round(app.document.size / 1024))} KB)` : "Not attached"}
                        </p>
                        <p className="mt-0.5 text-xs text-stone-500">Stored privately · download is logged and authorized.</p>
                      </div>
                      {app.reviewNote ? (
                        <div className="rounded-lg bg-cream px-3 py-2 text-xs leading-relaxed text-stone-700">
                          <strong>Reviewer note:</strong> {app.reviewNote}
                        </div>
                      ) : null}
                      <p className="text-xs text-stone-500">Applied {formatDate(app.createdAt)}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {appMeta.totalPages > 1 ? (
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-stone-600">
                Page <span className="font-semibold text-stone-900">{appMeta.page}</span> of {appMeta.totalPages}
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={!appMeta.hasPrev || appsLoading} onClick={() => setAppPage((p) => Math.max(1, p - 1))}>
                  Previous
                </Button>
                <Button variant="outline" size="sm" disabled={!appMeta.hasNext || appsLoading} onClick={() => setAppPage((p) => p + 1)}>
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ["", "All", sellerCounts.pending + sellerCounts.approved + sellerCounts.rejected + sellerCounts.unspecified],
                ["pending", "Pending", sellerCounts.pending],
                ["approved", "Approved", sellerCounts.approved],
                ["rejected", "Rejected", sellerCounts.rejected],
                ["unspecified", "Unspecified", sellerCounts.unspecified],
              ] as Array<[string, string, number]>
            ).map(([value, label, count]) => (
              <button
                key={value || "all"}
                type="button"
                onClick={() => {
                  setSellerStatus(value);
                  setSellerPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  sellerStatus === value ? "bg-stone-900 text-white" : "bg-white text-stone-700 ring-1 ring-stone-200 hover:bg-stone-50"
                }`}
              >
                {label} <span className="ml-0.5 opacity-70">({count})</span>
              </button>
            ))}
          </div>

          <div className="card overflow-hidden">
            {sellersLoading && sellers.length === 0 ? (
              <div className="space-y-3 p-5" aria-hidden>
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="h-14 animate-pulse rounded-xl bg-stone-100" />
                ))}
              </div>
            ) : sellers.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon={<Store className="h-6 w-6" aria-hidden />}
                  title="No seller accounts match"
                  description="Seller accounts appear here when users sign up as sellers or get promoted by an admin."
                  className="border-0 bg-transparent"
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className={`w-full min-w-[780px] text-left text-sm ${sellersLoading ? "opacity-60" : ""}`}>
                  <thead className="border-b border-stone-100 bg-cream/70 text-xs tracking-wide text-stone-500 uppercase">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-semibold">Seller</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Business</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Joined</th>
                      <th scope="col" className="px-4 py-3 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {sellers.map((seller) => (
                      <tr key={seller.id} className="transition hover:bg-cream/50">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-stone-900">{seller.name || "—"}</p>
                          <p className="text-xs text-stone-500">{seller.email}</p>
                          {seller.isBanned ? <p className="mt-0.5 text-xs font-semibold text-rose-700">Account banned</p> : null}
                        </td>
                        <td className="max-w-60 px-4 py-3">
                          <p className="font-medium text-stone-800">{seller.businessName || "—"}</p>
                          {seller.businessDescription ? (
                            <p className="mt-0.5 line-clamp-2 text-xs text-stone-500">{seller.businessDescription}</p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={(seller.sellerStatus as string | null) || "unspecified"} />
                        </td>
                        <td className="px-4 py-3 text-xs whitespace-nowrap text-stone-600">{formatDate(seller.createdAt)}</td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            {(seller.sellerStatus as string | null) === "pending" || (seller.sellerStatus as string | null) === "unspecified" || !seller.sellerStatus ? (
                              <Button
                                variant="primary"
                                size="sm"
                                disabled={seller.isBanned}
                                onClick={() => openAction({ kind: "approve-seller", user: seller })}
                              >
                                <Check className="h-3.5 w-3.5" aria-hidden /> Approve
                              </Button>
                            ) : null}
                            {seller.sellerStatus !== "rejected" ? (
                              <Button
                                variant="outline"
                                size="sm"
                                className="text-rose-700 hover:border-rose-200 hover:bg-rose-50"
                                onClick={() => openAction({ kind: "reject-seller", user: seller })}
                              >
                                <X className="h-3.5 w-3.5" aria-hidden /> Reject
                              </Button>
                            ) : (
                              <Button variant="outline" size="sm" onClick={() => openAction({ kind: "approve-seller", user: seller })}>
                                <Check className="h-3.5 w-3.5" aria-hidden /> Approve
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {sellerMeta.totalPages > 1 ? (
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-stone-600">
                Page <span className="font-semibold text-stone-900">{sellerMeta.page}</span> of {sellerMeta.totalPages}
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={!sellerMeta.hasPrev || sellersLoading} onClick={() => setSellerPage((p) => Math.max(1, p - 1))}>
                  Previous
                </Button>
                <Button variant="outline" size="sm" disabled={!sellerMeta.hasNext || sellersLoading} onClick={() => setSellerPage((p) => p + 1)}>
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </>
      )}

      <Modal
        open={Boolean(action)}
        onClose={() => (actionBusy ? undefined : setAction(null))}
        title={
          action?.kind === "approve-application"
            ? "Approve seller application?"
            : action?.kind === "reject-application"
              ? "Reject seller application?"
              : action?.kind === "approve-seller"
                ? "Approve seller account?"
                : "Reject seller account?"
        }
        description={
          action?.kind === "approve-application"
            ? "The applicant becomes an approved seller and can create listings immediately."
            : action?.kind === "reject-application"
              ? "The applicant stays a buyer and can submit an updated application later."
              : action?.kind === "approve-seller"
                ? "The seller account is approved and seller tools unlock."
                : "The seller stays on the pending status page and can contact support."
        }
        size="sm"
        footer={
          <>
            <Button variant="ghost" disabled={actionBusy} onClick={() => setAction(null)}>
              Cancel
            </Button>
            <Button
              variant={action?.kind === "reject-application" || action?.kind === "reject-seller" ? "danger" : "primary"}
              loading={actionBusy}
              onClick={() => void submitAction()}
            >
              {action?.kind === "approve-application"
                ? "Approve application"
                : action?.kind === "reject-application"
                  ? "Reject application"
                  : action?.kind === "approve-seller"
                    ? "Approve seller"
                    : "Reject seller"}
            </Button>
          </>
        }
      >
        {action ? (
          <>
            <p className="text-sm text-stone-600">
              {action.kind === "approve-application" || action.kind === "reject-application" ? (
                <>
                  Application from <strong className="text-stone-900">{action.app.businessName}</strong>
                  {action.app.applicant ? ` (${action.app.applicant.email})` : ""}.
                </>
              ) : (
                <>
                  Seller account for <strong className="text-stone-900">{action.user.name || action.user.email}</strong>.
                </>
              )}
            </p>
            {actionError ? (
              <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900">
                {actionError}
              </p>
            ) : null}
            <div className="mt-4">
              <label htmlFor="decision-note" className="field-label">
                Note{" "}
                {action.kind === "reject-application" || action.kind === "reject-seller" ? (
                  <span className="text-rose-600">*</span>
                ) : (
                  <span className="font-normal text-stone-400">(optional)</span>
                )}
              </label>
              <textarea
                id="decision-note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                rows={3}
                maxLength={300}
                className="field-input"
                placeholder={
                  action.kind === "reject-application" || action.kind === "reject-seller"
                    ? "Explain what needs to change before applying again."
                    : "Optional message included in the notification email."
                }
              />
              <p className="mt-1 text-xs text-stone-500">
                {note.trim().length}/300 · shared with the applicant in their notification
              </p>
            </div>
          </>
        ) : null}
      </Modal>
    </div>
  );
}
