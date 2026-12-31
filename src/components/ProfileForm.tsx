"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { BadgeCheck, Camera, Save, ShieldCheck, Store } from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api";
import type { User } from "@/lib/types";
import SafeImage from "./SafeImage";
import { Button, CardLoader, ErrorAlert, Field, Input, Textarea } from "./ui";
import { useToast } from "./toast";

const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_BYTES = 5 * 1024 * 1024;

export default function ProfileForm() {
  const toast = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [profileImage, setProfileImage] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const fileRef = useRef<HTMLInputElement>(null);

  const applyUser = useCallback((next: User) => {
    setUser(next);
    setName(next.name || "");
    setPhone(next.phone || "");
    setAddress(next.address || "");
    setProfileImage(next.profileImage || "");
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await apiFetch<{ user: User }>("/users/me", { auth: "required" });
      applyUser(data.user);
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : "Could not load your profile. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [applyUser]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function uploadImage(file: File) {
    if (!ACCEPTED.includes(file.type)) {
      setError("Unsupported image type. Use JPEG, PNG, WebP or GIF.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("That image is larger than 5 MB. Please choose a smaller file.");
      return;
    }
    setError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const uploaded = await apiFetch<{ url: string; displayUrl?: string }>("/uploads/image", {
        method: "POST",
        auth: "required",
        body: formData,
      });
      setProfileImage(uploaded.url);
      toast.success("Image uploaded. Save your profile to keep this photo.", "Photo ready");
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Image upload failed. Please try again.";
      setError(message);
      toast.error(message);
    } finally {
      setUploading(false);
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const found: Record<string, string> = {};
    if (name.trim().length < 2) found.name = "Name must be at least 2 characters.";
    if (phone.trim() && !/^[0-9+\-\s()]{6,20}$/.test(phone.trim())) {
      found.phone = "Enter a valid phone number (6–20 digits).";
    }
    if (address.trim().length > 250) found.address = "Address must be 250 characters or fewer.";
    setFieldErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      const data = await apiFetch<{ user: User }>("/users/me", {
        method: "PATCH",
        auth: "required",
        body: {
          name: name.trim(),
          phone: phone.trim(),
          address: address.trim(),
          profileImage: profileImage.trim(),
        },
      });
      applyUser(data.user);
      toast.success("Your profile details were updated.", "Profile saved");
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Could not save your profile. Please try again.";
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="card p-6">
        <CardLoader rows={4} />
      </div>
    );
  }

  if (loadError || !user) {
    return (
      <div className="card p-6">
        <ErrorAlert message={loadError || "Profile unavailable."} />
        <Button variant="outline" onClick={() => void load()}>
          Try again
        </Button>
      </div>
    );
  }

  const canApply = user.role === "user";

  return (
    <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr] xl:items-start">
      <form onSubmit={onSubmit} className="card p-6 sm:p-8" noValidate>
        <h2 className="font-display text-2xl font-semibold text-stone-900">Personal information</h2>
        <p className="mt-1 text-sm text-stone-600">
          Your name and photo appear on reviews and orders. Your phone and address are only used to pre-fill checkout.
        </p>

        {error ? (
          <div className="mt-5">
            <ErrorAlert message={error} />
          </div>
        ) : null}

        <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-full border border-stone-200 bg-brand-50">
            {profileImage ? (
              <SafeImage src={profileImage} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="flex h-full w-full items-center justify-center font-display text-3xl font-semibold text-brand-700">
                {(user.name || user.email || "U").slice(0, 1).toUpperCase()}
              </span>
            )}
          </div>
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                loading={uploading}
                onClick={() => fileRef.current?.click()}
              >
                <Camera className="h-4 w-4" aria-hidden /> {uploading ? "Uploading…" : "Change photo"}
              </Button>
              {profileImage ? (
                <Button type="button" variant="ghost" size="sm" onClick={() => setProfileImage("")}>
                  Remove photo
                </Button>
              ) : null}
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void uploadImage(file);
                  event.target.value = "";
                }}
              />
            </div>
            <p className="text-xs text-stone-500">JPEG, PNG, WebP or GIF · up to 5 MB. Uploaded to ImgBB.</p>
            <label className="block">
              <span className="field-label">…or paste an image URL</span>
              <Input
                value={profileImage}
                onChange={(event) => setProfileImage(event.target.value)}
                placeholder="https://…"
                maxLength={500}
                type="url"
              />
            </label>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="profile-name" required error={fieldErrors.name}>
            <Input
              id="profile-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={80}
              autoComplete="name"
              required
            />
          </Field>
          <Field label="Email address" htmlFor="profile-email" hint="The sign-in email can't be changed here.">
            <Input id="profile-email" value={user.email} readOnly disabled className="bg-stone-50 text-stone-500" />
          </Field>
          <Field label="Phone number" htmlFor="profile-phone" error={fieldErrors.phone} hint="Optional · used to pre-fill checkout.">
            <Input
              id="profile-phone"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              maxLength={20}
              autoComplete="tel"
              placeholder="+880 1XXX-XXXXXX"
            />
          </Field>
          <Field label="Default delivery address" htmlFor="profile-address" error={fieldErrors.address} hint="Optional · street, area, city.">
            <Textarea
              id="profile-address"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              maxLength={250}
              rows={2}
              autoComplete="street-address"
              placeholder="House, road, area, city"
              className="min-h-0"
            />
          </Field>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button type="submit" size="lg" loading={saving}>
            <Save className="h-4 w-4" aria-hidden /> Save changes
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={saving}
            onClick={() => {
              setName(user.name || "");
              setPhone(user.phone || "");
              setAddress(user.address || "");
              setProfileImage(user.profileImage || "");
              setFieldErrors({});
              setError(null);
            }}
          >
            Reset
          </Button>
        </div>
      </form>

      <aside className="space-y-5">
        <section className="card p-5">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-stone-900">
            <ShieldCheck className="h-5 w-5 text-brand-700" aria-hidden /> Account
          </h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-stone-500">Email status</dt>
              <dd className={user.emailVerified ? "font-medium text-emerald-700" : "font-medium text-stone-700"}>
                {user.emailVerified ? "Verified" : "Not verified"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-stone-500">Role</dt>
              <dd className="font-medium text-stone-900 capitalize">{user.role}</dd>
            </div>
            {user.role === "seller" ? (
              <div className="flex items-center justify-between gap-3">
                <dt className="text-stone-500">Seller status</dt>
                <dd className="font-medium text-stone-900 capitalize">{user.sellerStatus || "—"}</dd>
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-3">
              <dt className="text-stone-500">Wishlist items</dt>
              <dd className="font-medium text-stone-900">{user.wishlistCount}</dd>
            </div>
          </dl>
        </section>

        {user.role === "seller" ? (
          <section className="rounded-2xl border border-brand-200 bg-brand-50 p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-brand-950">
              {user.sellerStatus === "approved" ? (
                <BadgeCheck className="h-5 w-5 text-brand-700" aria-hidden />
              ) : (
                <Store className="h-5 w-5 text-brand-700" aria-hidden />
              )}
              {user.businessName || "Seller account"}
            </h2>
            {user.businessDescription ? (
              <p className="mt-2 text-sm leading-relaxed text-brand-900/85">{user.businessDescription}</p>
            ) : null}
            <Link
              href={user.sellerStatus === "approved" ? "/dashboard/seller" : "/dashboard/seller/status"}
              className="mt-4 inline-flex text-sm font-semibold text-brand-800 underline"
            >
              {user.sellerStatus === "approved" ? "Go to seller dashboard" : "View seller application status"}
            </Link>
          </section>
        ) : null}

        {canApply ? (
          <section className="rounded-2xl bg-gradient-to-br from-brand-800 to-brand-950 p-5 text-white">
            <h2 className="font-display text-lg font-semibold">Want to start selling?</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-brand-50/80">
              Apply for a seller account with your business details and one verification document.
            </p>
            <Link href="/become-seller" className="mt-4 inline-flex text-sm font-semibold text-accent-300 underline">
              Become a seller
            </Link>
          </section>
        ) : null}
      </aside>
    </div>
  );
}
