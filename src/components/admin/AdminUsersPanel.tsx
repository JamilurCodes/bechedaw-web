"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Ban, Eye, RefreshCw, Search, ShieldCheck, UserCheck, Users } from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api";
import { formatDate, formatMinor } from "@/lib/format";
import type { AdminUserDetail, PageMeta, User } from "@/lib/types";
import Modal from "../Modal";
import { Badge, Button, EmptyState, ErrorAlert, Input, Select } from "../ui";
import { useToast } from "../toast";

const EMPTY_META: PageMeta = { page: 1, pageSize: 15, total: 0, totalPages: 0, hasPrev: false, hasNext: false };

type UsersResponse = { users: User[]; counts: { admin: number; user: number; seller: number }; meta: PageMeta };

export default function AdminUsersPanel() {
  const toast = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [counts, setCounts] = useState({ admin: 0, user: 0, seller: 0 });
  const [meta, setMeta] = useState<PageMeta>(EMPTY_META);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const [appliedQ, setAppliedQ] = useState("");
  const [role, setRole] = useState("");
  const [banned, setBanned] = useState("");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [detailId, setDetailId] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminUserDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const [banTarget, setBanTarget] = useState<User | null>(null);
  const [banReason, setBanReason] = useState("");
  const [banBusy, setBanBusy] = useState(false);
  const [banError, setBanError] = useState<string | null>(null);

  const [promoteTarget, setPromoteTarget] = useState<User | null>(null);
  const [promoteName, setPromoteName] = useState("");
  const [promoteBusy, setPromoteBusy] = useState(false);
  const [promoteError, setPromoteError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAppliedQ((current) => {
        const next = q.trim();
        if (next !== current) setPage(1);
        return next;
      });
    }, 450);
    return () => window.clearTimeout(timer);
  }, [q]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<UsersResponse>("/admin/users", {
        auth: "required",
        query: {
          page,
          limit: 15,
          q: appliedQ || undefined,
          role: role || undefined,
          banned: banned || undefined,
        },
      });
      setUsers(Array.isArray(data.users) ? data.users : []);
      setCounts(data.counts || { admin: 0, user: 0, seller: 0 });
      setMeta(data.meta || EMPTY_META);
    } catch (err) {
      setUsers([]);
      setError(err instanceof ApiError ? err.message : "Could not load users. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [appliedQ, banned, page, role]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load, reloadKey]);

  const openDetail = useCallback(async (id: string) => {
    setDetailId(id);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    try {
      const data = await apiFetch<AdminUserDetail>(`/admin/users/${id}`, { auth: "required" });
      setDetail(data);
    } catch (err) {
      setDetailError(err instanceof ApiError ? err.message : "Could not load this user.");
    } finally {
      setDetailLoading(false);
    }
  }, []);

  async function submitBan() {
    if (!banTarget) return;
    if (banReason.trim().length < 3) {
      setBanError("Please provide a short reason (at least 3 characters).");
      return;
    }
    setBanBusy(true);
    setBanError(null);
    try {
      await apiFetch(`/admin/users/${banTarget.id}/ban`, {
        method: "PATCH",
        auth: "required",
        body: { banned: true, reason: banReason.trim() },
      });
      toast.success(`${banTarget.name || banTarget.email} can no longer sign in.`, "User banned");
      setBanTarget(null);
      setBanReason("");
      setReloadKey((key) => key + 1);
    } catch (err) {
      setBanError(err instanceof ApiError ? err.message : "Could not ban this user.");
    } finally {
      setBanBusy(false);
    }
  }

  async function unban(user: User) {
    try {
      await apiFetch(`/admin/users/${user.id}/ban`, {
        method: "PATCH",
        auth: "required",
        body: { banned: false, reason: "" },
      });
      toast.success(`${user.name || user.email} can sign in again.`, "User unbanned");
      setReloadKey((key) => key + 1);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not unban this user.");
    }
  }

  async function submitPromote() {
    if (!promoteTarget) return;
    setPromoteBusy(true);
    setPromoteError(null);
    try {
      await apiFetch(`/admin/sellers/${promoteTarget.id}/make-seller`, {
        method: "POST",
        auth: "required",
        body: promoteName.trim() ? { businessName: promoteName.trim(), note: "Promoted by admin" } : { note: "Promoted by admin" },
      });
      toast.success(`${promoteTarget.name || promoteTarget.email} is now an approved seller.`, "Seller created");
      setPromoteTarget(null);
      setPromoteName("");
      setReloadKey((key) => key + 1);
    } catch (err) {
      setPromoteError(err instanceof ApiError ? err.message : "Could not promote this user.");
    } finally {
      setPromoteBusy(false);
    }
  }

  const hasFilters = Boolean(appliedQ || role || banned);

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_170px_170px_auto] lg:items-end">
          <div>
            <label htmlFor="users-q" className="field-label">
              Search users
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" aria-hidden />
              <Input
                id="users-q"
                value={q}
                onChange={(event) => setQ(event.target.value)}
                placeholder="Name, email or business"
                className="pl-9"
                maxLength={100}
              />
            </div>
          </div>
          <div>
            <label htmlFor="users-role" className="field-label">
              Role
            </label>
            <Select
              id="users-role"
              value={role}
              onChange={(event) => {
                setRole(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All roles ({counts.admin + counts.user + counts.seller})</option>
              <option value="user">Buyers ({counts.user})</option>
              <option value="seller">Sellers ({counts.seller})</option>
              <option value="admin">Admins ({counts.admin})</option>
            </Select>
          </div>
          <div>
            <label htmlFor="users-banned" className="field-label">
              Account status
            </label>
            <Select
              id="users-banned"
              value={banned}
              onChange={(event) => {
                setBanned(event.target.value);
                setPage(1);
              }}
            >
              <option value="">Any status</option>
              <option value="false">Active</option>
              <option value="true">Banned</option>
            </Select>
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" size="md" onClick={() => setReloadKey((key) => key + 1)} loading={loading}>
              <RefreshCw className="h-4 w-4" aria-hidden /> Refresh
            </Button>
            {hasFilters ? (
              <Button
                variant="ghost"
                size="md"
                onClick={() => {
                  setQ("");
                  setAppliedQ("");
                  setRole("");
                  setBanned("");
                  setPage(1);
                }}
              >
                Clear
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      <ErrorAlert message={error} />

      <div className="card overflow-hidden">
        {loading && users.length === 0 ? (
          <div className="space-y-3 p-5" aria-hidden>
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="h-14 animate-pulse rounded-xl bg-stone-100" />
            ))}
          </div>
        ) : users.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<Users className="h-6 w-6" aria-hidden />}
              title="No users match these filters"
              description="Try a different search term or clear the filters."
              className="border-0 bg-transparent"
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className={`w-full min-w-[820px] text-left text-sm ${loading ? "opacity-60" : ""}`}>
              <thead className="border-b border-stone-100 bg-cream/70 text-xs tracking-wide text-stone-500 uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">User</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Role</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Seller status</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Joined</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {users.map((user) => (
                  <tr key={user.id} className="transition hover:bg-cream/50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-stone-900">{user.name || "—"}</p>
                      <p className="text-xs text-stone-500">{user.email}</p>
                      {user.businessName ? <p className="mt-0.5 text-xs text-brand-700">{user.businessName}</p> : null}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        className={
                          user.role === "admin"
                            ? "bg-violet-50 text-violet-800 ring-violet-500/20"
                            : user.role === "seller"
                              ? "bg-brand-50 text-brand-800 ring-brand-600/20"
                              : "bg-stone-100 text-stone-700 ring-stone-500/20"
                        }
                      >
                        {user.role}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-stone-600 capitalize">{user.sellerStatus || "—"}</td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap text-stone-600">{formatDate(user.createdAt)}</td>
                    <td className="px-4 py-3">
                      {user.isBanned ? (
                        <Badge className="bg-rose-50 text-rose-800 ring-rose-500/20">Banned</Badge>
                      ) : (
                        <Badge className="bg-emerald-50 text-emerald-800 ring-emerald-500/20">Active</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <Button variant="ghost" size="sm" onClick={() => void openDetail(user.id)}>
                          <Eye className="h-3.5 w-3.5" aria-hidden /> View
                        </Button>
                        {user.role === "user" && !user.isBanned ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-brand-700 hover:bg-brand-50"
                            onClick={() => {
                              setPromoteError(null);
                              setPromoteName("");
                              setPromoteTarget(user);
                            }}
                          >
                            <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Make seller
                          </Button>
                        ) : null}
                        {user.role !== "admin" ? (
                          user.isBanned ? (
                            <Button variant="ghost" size="sm" className="text-emerald-700 hover:bg-emerald-50" onClick={() => void unban(user)}>
                              <UserCheck className="h-3.5 w-3.5" aria-hidden /> Unban
                            </Button>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-rose-700 hover:bg-rose-50"
                              onClick={() => {
                                setBanError(null);
                                setBanReason("");
                                setBanTarget(user);
                              }}
                            >
                              <Ban className="h-3.5 w-3.5" aria-hidden /> Ban
                            </Button>
                          )
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {meta.totalPages > 1 ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-stone-600">
            Page <span className="font-semibold text-stone-900">{meta.page}</span> of {meta.totalPages} ·{" "}
            {meta.total.toLocaleString("en-US")} users
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={!meta.hasPrev || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
              Previous
            </Button>
            <Button variant="outline" size="sm" disabled={!meta.hasNext || loading} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      ) : null}

      <Modal
        open={Boolean(detailId)}
        onClose={() => setDetailId(null)}
        title="User details"
        description="Account summary and activity counts. Password hashes and auth tokens are never included."
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDetailId(null)}>
              Close
            </Button>
            {detail && detail.user.role !== "admin" ? (
              detail.user.isBanned ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    void unban(detail.user);
                    setDetailId(null);
                  }}
                >
                  Unban user
                </Button>
              ) : (
                <Button
                  variant="danger"
                  onClick={() => {
                    setBanError(null);
                    setBanReason("");
                    setBanTarget(detail.user);
                    setDetailId(null);
                  }}
                >
                  Ban user
                </Button>
              )
            ) : null}
          </>
        }
      >
        {detailLoading ? (
          <div className="space-y-3" aria-hidden>
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-10 animate-pulse rounded-lg bg-stone-100" />
            ))}
          </div>
        ) : detailError ? (
          <ErrorAlert message={detailError} />
        ) : detail ? (
          <div className="space-y-4">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              {[
                ["Name", detail.user.name || "—"],
                ["Email", detail.user.email],
                ["Role", detail.user.role],
                ["Seller status", detail.user.sellerStatus || "—"],
                ["Phone", detail.user.phone || "—"],
                ["Joined", formatDate(detail.user.createdAt)],
                ["Business name", detail.user.businessName || "—"],
                ["Account", detail.user.isBanned ? "Banned" : "Active"],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-cream px-3.5 py-2.5">
                  <dt className="text-xs text-stone-500">{label}</dt>
                  <dd className="mt-0.5 font-medium break-words text-stone-900">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ["Purchases", detail.stats.buyerOrders],
                ["Sales", detail.stats.sellerOrders],
                ["Listings", detail.stats.listings],
                ["Applications", detail.stats.applications],
              ].map(([label, value]) => (
                <div key={String(label)} className="rounded-xl border border-stone-200 p-3 text-center">
                  <p className="font-display text-xl font-semibold text-stone-900">{value}</p>
                  <p className="text-xs text-stone-500">{label}</p>
                </div>
              ))}
            </div>
            <p className="text-sm text-stone-600">
              Total spent on paid orders:{" "}
              <strong className="text-stone-900">{formatMinor(detail.stats.totalSpentMinor)}</strong>
            </p>
            <div className="flex flex-wrap gap-3 border-t border-stone-100 pt-3 text-sm">
              {detail.user.role === "seller" ? (
                <Link href={`/dashboard/admin/listings?sellerId=${detail.user.id}`} className="font-semibold text-brand-700 hover:underline">
                  View listings
                </Link>
              ) : null}
              <Link href={`/dashboard/admin/orders?q=${encodeURIComponent(detail.user.email)}`} className="font-semibold text-brand-700 hover:underline">
                Search orders
              </Link>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(banTarget)}
        onClose={() => (banBusy ? undefined : setBanTarget(null))}
        title="Ban this user?"
        description="Banned users can't sign in or use the marketplace. Their sessions are revoked immediately."
        size="sm"
        footer={
          <>
            <Button variant="ghost" disabled={banBusy} onClick={() => setBanTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" loading={banBusy} onClick={() => void submitBan()}>
              Ban user
            </Button>
          </>
        }
      >
        <p className="text-sm text-stone-600">
          <strong className="text-stone-900">{banTarget?.name || banTarget?.email}</strong> will be blocked from signing in
          and from all authenticated actions.
        </p>
        {banError ? (
          <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900">
            {banError}
          </p>
        ) : null}
        <div className="mt-4">
          <label htmlFor="ban-reason" className="field-label">
            Reason <span className="text-rose-600">*</span>
          </label>
          <textarea
            id="ban-reason"
            value={banReason}
            onChange={(event) => setBanReason(event.target.value)}
            rows={3}
            maxLength={300}
            className="field-input"
            placeholder="e.g. Repeated fraudulent listings after warning."
          />
          <p className="mt-1 text-xs text-stone-500">{banReason.trim().length}/300 · recorded in the audit log</p>
        </div>
      </Modal>

      <Modal
        open={Boolean(promoteTarget)}
        onClose={() => (promoteBusy ? undefined : setPromoteTarget(null))}
        title="Make this user a seller?"
        description="The account becomes an approved seller immediately and can start creating listings."
        size="sm"
        footer={
          <>
            <Button variant="ghost" disabled={promoteBusy} onClick={() => setPromoteTarget(null)}>
              Cancel
            </Button>
            <Button loading={promoteBusy} onClick={() => void submitPromote()}>
              Make seller
            </Button>
          </>
        }
      >
        <p className="text-sm text-stone-600">
          Promote <strong className="text-stone-900">{promoteTarget?.name || promoteTarget?.email}</strong> to an approved
          seller account.
        </p>
        {promoteError ? (
          <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900">
            {promoteError}
          </p>
        ) : null}
        <div className="mt-4">
          <label htmlFor="promote-name" className="field-label">
            Business name <span className="font-normal text-stone-400">(optional)</span>
          </label>
          <Input
            id="promote-name"
            value={promoteName}
            onChange={(event) => setPromoteName(event.target.value)}
            maxLength={80}
            placeholder={promoteTarget?.name || "Business name"}
          />
          <p className="mt-1 text-xs text-stone-500">Defaults to the user&apos;s name when left empty.</p>
        </div>
      </Modal>
    </div>
  );
}
