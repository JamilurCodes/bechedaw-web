"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { CreditCard, LockKeyhole, MapPin, ShieldCheck, TriangleAlert } from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api";
import { CONDITION_LABELS, formatMoney } from "@/lib/format";
import type { CheckoutResult, Listing } from "@/lib/types";
import SafeImage from "./SafeImage";
import { buttonClasses, Button, ErrorAlert, Field, Input, Textarea } from "./ui";

type Props = {
  listing: Listing;
  defaults: { fullName: string; phone: string; address: string };
  isOwner: boolean;
  alreadyPaid?: { orderId: string } | null;
};

const PHONE_RE = /^[0-9+\-\s()]{6,20}$/;

export default function CheckoutForm({ listing, defaults, isOwner, alreadyPaid }: Props) {
  const [fullName, setFullName] = useState(defaults.fullName);
  const [phone, setPhone] = useState(defaults.phone);
  const [address, setAddress] = useState(defaults.address);
  const [city, setCity] = useState("");
  const [area, setArea] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [stage, setStage] = useState<"idle" | "creating" | "redirecting">("idle");

  const unavailable = listing.archived || listing.status !== "approved";

  function validate(): Record<string, string> {
    const next: Record<string, string> = {};
    if (fullName.trim().length < 2) next.fullName = "Please enter the recipient's full name.";
    if (!PHONE_RE.test(phone.trim())) next.phone = "Enter a valid phone number (6–20 digits, may include +, -, spaces).";
    if (address.trim().length < 5) next.address = "Please enter your street address (at least 5 characters).";
    if (city.trim().length < 2) next.city = "Please enter your city.";
    if (area.trim().length > 80) next.area = "Area must be 80 characters or fewer.";
    if (postalCode.trim().length > 12) next.postalCode = "Postal code must be 12 characters or fewer.";
    if (notes.trim().length > 300) next.notes = "Notes must be 300 characters or fewer.";
    return next;
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setErrorCode(null);
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    setStage("creating");
    try {
      const result = await apiFetch<CheckoutResult>("/payments/checkout", {
        method: "POST",
        auth: "required",
        body: {
          listingId: listing.id,
          shippingAddress: {
            fullName: fullName.trim(),
            phone: phone.trim(),
            address: address.trim(),
            city: city.trim(),
            area: area.trim(),
            postalCode: postalCode.trim(),
            notes: notes.trim(),
          },
        },
      });
      if (!result?.checkoutUrl) {
        setError("Stripe did not return a checkout link. Please try again.");
        setSubmitting(false);
        setStage("idle");
        return;
      }
      setStage("redirecting");
      // Leave the button in its loading state while the browser navigates to Stripe.
      window.location.assign(result.checkoutUrl);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setErrorCode(err.code);
      } else {
        setError("Something unexpected happened while starting checkout. Please try again.");
      }
      setSubmitting(false);
      setStage("idle");
    }
  }

  if (isOwner) {
    return (
      <div className="card p-8 text-center">
        <TriangleAlert className="mx-auto h-10 w-10 text-amber-500" aria-hidden />
        <h2 className="mt-3 font-display text-2xl font-semibold text-stone-900">This is your own listing</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-stone-600">
          You can&apos;t buy an item you listed. Share it with friends or manage it from your seller dashboard.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/dashboard/seller/listings" className={buttonClasses("primary", "md")}>
            Manage my listings
          </Link>
          <Link href={`/listings/${listing.id}`} className={buttonClasses("outline", "md")}>
            Back to listing
          </Link>
        </div>
      </div>
    );
  }

  if (alreadyPaid) {
    return (
      <div className="card p-8 text-center">
        <ShieldCheck className="mx-auto h-10 w-10 text-emerald-600" aria-hidden />
        <h2 className="mt-3 font-display text-2xl font-semibold text-stone-900">Looks like this item is already yours</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-stone-600">
          We found a paid order for this listing on your account. Check its details in your orders.
        </p>
        <Link href={`/dashboard/user/orders/${alreadyPaid.orderId}`} className={buttonClasses("primary", "md", "mt-6")}>
          View my order
        </Link>
      </div>
    );
  }

  if (unavailable) {
    return (
      <div className="card p-8 text-center">
        <TriangleAlert className="mx-auto h-10 w-10 text-amber-500" aria-hidden />
        <h2 className="mt-3 font-display text-2xl font-semibold text-stone-900">
          {listing.status === "sold" ? "This item has already been sold" : "This listing isn't available right now"}
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-stone-600">
          The listing may have been sold, reserved or removed while you were browsing. Have a look at similar items
          instead.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href={listing.category ? `/categories/${listing.category.slug}` : "/listings"}
            className={buttonClasses("primary", "md")}
          >
            Browse similar listings
          </Link>
          <Link href="/listings" className={buttonClasses("outline", "md")}>
            All listings
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
      <section className="card p-6 sm:p-8">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <MapPin className="h-4 w-4" aria-hidden />
          </span>
          <div>
            <h2 className="font-display text-xl font-semibold text-stone-900">Shipping details</h2>
            <p className="text-xs text-stone-500">Shared with the seller so they can deliver your item.</p>
          </div>
        </div>

        {error ? (
          <div className="mt-5">
            <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <div>
                <p>{error}</p>
                {errorCode === "LISTING_RESERVED" || errorCode === "LISTING_SOLD" || errorCode === "CHECKOUT_IN_PROGRESS" ? (
                  <p className="mt-1 text-rose-800/80">
                    Your account is still signed in. You can resume this checkout from your{" "}
                    <Link href="/dashboard/user/orders" className="font-semibold underline">
                      orders page
                    </Link>{" "}
                    or try again shortly.
                  </p>
                ) : null}
                {errorCode === "STRIPE_UNAVAILABLE" ? (
                  <p className="mt-1 text-rose-800/80">
                    No charge was made. Click the button again to retry — we&apos;ll reuse the same pending order.
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="ship-fullName" required error={errors.fullName} className="sm:col-span-2">
            <Input
              id="ship-fullName"
              autoComplete="name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              maxLength={80}
              required
              placeholder="Who should the seller address the parcel to?"
            />
          </Field>
          <Field label="Phone number" htmlFor="ship-phone" required error={errors.phone}>
            <Input
              id="ship-phone"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              maxLength={20}
              required
              placeholder="+880 1XXX-XXXXXX"
            />
          </Field>
          <Field label="City" htmlFor="ship-city" required error={errors.city}>
            <Input
              id="ship-city"
              autoComplete="address-level2"
              value={city}
              onChange={(event) => setCity(event.target.value)}
              maxLength={60}
              required
              placeholder="e.g. Dhaka"
            />
          </Field>
          <Field label="Street address" htmlFor="ship-address" required error={errors.address} className="sm:col-span-2">
            <Textarea
              id="ship-address"
              autoComplete="street-address"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              maxLength={200}
              rows={2}
              required
              placeholder="House, road, block or village"
            />
          </Field>
          <Field label="Area / thana" htmlFor="ship-area" error={errors.area} hint="Optional">
            <Input
              id="ship-area"
              value={area}
              onChange={(event) => setArea(event.target.value)}
              maxLength={80}
              placeholder="e.g. Dhanmondi"
            />
          </Field>
          <Field label="Postal code" htmlFor="ship-postal" error={errors.postalCode} hint="Optional">
            <Input
              id="ship-postal"
              inputMode="numeric"
              autoComplete="postal-code"
              value={postalCode}
              onChange={(event) => setPostalCode(event.target.value.replace(/[^\d-]/g, ""))}
              maxLength={12}
              placeholder="e.g. 1209"
            />
          </Field>
          <Field
            label="Delivery notes"
            htmlFor="ship-notes"
            error={errors.notes}
            hint={`${notes.trim().length}/300 · optional`}
            className="sm:col-span-2"
          >
            <Textarea
              id="ship-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              maxLength={300}
              rows={2}
              placeholder="Landmark, preferred delivery time, or anything the seller should know."
            />
          </Field>
        </div>

        <div className="mt-6 flex items-start gap-2.5 rounded-xl bg-brand-50 px-4 py-3 text-xs leading-relaxed text-brand-900">
          <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden />
          You&apos;ll enter card details on Stripe&apos;s secure hosted checkout page. Bechedaw never sees or stores your
          card number.
        </div>
      </section>

      <aside className="space-y-5 lg:sticky lg:top-24">
        <section className="card overflow-hidden">
          <div className="flex gap-4 p-5">
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-stone-100">
              <SafeImage src={listing.images?.[0]} alt={listing.title} className="h-full w-full object-cover" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium tracking-wide text-stone-500 uppercase">Order summary</p>
              <Link href={`/listings/${listing.id}`} className="mt-1 line-clamp-2 font-display text-lg leading-snug font-semibold text-stone-900 hover:text-brand-700">
                {listing.title}
              </Link>
              <p className="mt-1 text-xs text-stone-500">
                {CONDITION_LABELS[listing.condition] || listing.condition} · {listing.location}
              </p>
              <p className="mt-1 text-xs text-stone-500">Sold by {listing.seller?.name || "Bechedaw seller"}</p>
            </div>
          </div>
          <dl className="space-y-2.5 border-t border-stone-100 px-5 py-4 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-stone-600">Item price</dt>
              <dd className="font-medium text-stone-900">{formatMoney(listing.price, listing.currency)}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-stone-600">Delivery</dt>
              <dd className="text-stone-600">Arranged with seller</dd>
            </div>
            <div className="flex items-center justify-between border-t border-stone-100 pt-3">
              <dt className="font-semibold text-stone-900">Total due today</dt>
              <dd className="font-sans text-2xl font-bold text-brand-900">{formatMoney(listing.price, listing.currency)}</dd>
            </div>
          </dl>
          <div className="border-t border-stone-100 bg-cream px-5 py-3 text-xs leading-relaxed text-stone-600">
            The amount is taken directly from this listing in our database and is locked in when you continue to Stripe.
          </div>
        </section>

        {error ? (
          <div className="lg:hidden">
            <ErrorAlert message={error} />
          </div>
        ) : null}

        <Button type="submit" size="lg" loading={submitting} className="w-full">
          <CreditCard className="h-5 w-5" aria-hidden />
          {stage === "redirecting"
            ? "Redirecting to Stripe…"
            : stage === "creating"
              ? "Starting secure checkout…"
              : `Continue to payment · ${formatMoney(listing.price, listing.currency)}`}
        </Button>
        <p className="text-center text-xs leading-relaxed text-stone-500">
          You&apos;ll be redirected to Stripe&apos;s secure checkout. The item is reserved for you while you pay.
        </p>
        <div className="flex items-start gap-2.5 rounded-xl border border-stone-200 bg-white px-4 py-3 text-xs leading-relaxed text-stone-600">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
          After payment, Stripe returns you to Bechedaw where we verify the transaction before confirming your order.
          If anything goes wrong, your sign-in stays active — you can safely retry.
        </div>
        <Link href={`/listings/${listing.id}`} className="block text-center text-sm font-medium text-stone-600 hover:text-brand-700">
          ← Back to listing
        </Link>
      </aside>
    </form>
  );
}
