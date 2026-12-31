"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ImagePlus, Info, Link2, Save, Trash2, UploadCloud } from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api";
import { CONDITIONS, CONDITION_LABELS, formatMoney } from "@/lib/format";
import type { Category, Listing, ListingCondition } from "@/lib/types";
import SafeImage from "./SafeImage";
import { buttonClasses, Button, CardLoader, ErrorAlert, Field, Input, Select, Textarea } from "./ui";
import { useToast } from "./toast";

const MAX_IMAGES = 6;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_BYTES = 5 * 1024 * 1024;

type Props = { mode: "create" } | { mode: "edit"; listingId: string };

export default function ListingForm(props: Props) {
  const router = useRouter();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [condition, setCondition] = useState<ListingCondition>("used");
  const [price, setPrice] = useState("");
  const [location, setLocation] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [imageUrl, setImageUrl] = useState("");
  const [currency, setCurrency] = useState("BDT");
  const [existingStatus, setExistingStatus] = useState<string | null>(null);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [uploadError, setUploadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const categoryData = await apiFetch<{ categories: Category[] }>("/categories", { auth: "optional" });
      const list = Array.isArray(categoryData?.categories) ? categoryData.categories : [];
      setCategories(list);
      if (props.mode === "edit") {
        const data = await apiFetch<{ listing: Listing }>(`/seller/listings/${props.listingId}`, { auth: "required" });
        const listing = data.listing;
        setTitle(listing.title || "");
        setDescription(listing.description || "");
        setCategoryId(listing.categoryId || listing.category?.id || "");
        setCondition(listing.condition || "used");
        setPrice(String(listing.price ?? ""));
        setLocation(listing.location || "");
        setImages(Array.isArray(listing.images) ? listing.images : []);
        setCurrency(listing.currency || "BDT");
        setExistingStatus(listing.status || null);
        // Make sure the listing's current category is selectable even if it was deactivated.
        if (listing.category && !list.some((c) => c.id === listing.category?.id)) {
          setCategories([...list, { ...listing.category, description: "", image: "", isActive: false } as Category]);
        }
      } else if (!categoryId && list.length > 0) {
        setCategoryId(list[0].id);
      }
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : "Could not load the listing form. Please try again.");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  function addImageUrl(url: string): string | null {
    const trimmed = url.trim();
    if (!trimmed) return "Enter an image URL first.";
    if (!/^https?:\/\/.+/i.test(trimmed)) return "Image URLs must start with http:// or https://.";
    if (images.includes(trimmed)) return "That image is already attached.";
    if (images.length >= MAX_IMAGES) return `You can attach up to ${MAX_IMAGES} images.`;
    setImages((current) => [...current, trimmed]);
    return null;
  }

  function onAddUrl() {
    const problem = addImageUrl(imageUrl);
    if (problem) {
      setUploadError(problem);
      return;
    }
    setUploadError(null);
    setImageUrl("");
  }

  async function onPickFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploadError(null);
    const incoming = Array.from(files);
    if (images.length + incoming.length > MAX_IMAGES) {
      setUploadError(`You can attach up to ${MAX_IMAGES} images. Remove one first or select fewer files.`);
      return;
    }
    setUploading(true);
    const uploaded: string[] = [];
    let failure: string | null = null;
    for (const file of incoming) {
      if (!ACCEPTED.includes(file.type)) {
        failure = `“${file.name}” is not a supported image type (JPEG, PNG, WebP or GIF).`;
        break;
      }
      if (file.size > MAX_BYTES) {
        failure = `“${file.name}” is larger than 5 MB.`;
        break;
      }
      try {
        const formData = new FormData();
        formData.append("image", file);
        const result = await apiFetch<{ url: string }>("/uploads/image", {
          method: "POST",
          auth: "required",
          body: formData,
        });
        uploaded.push(result.url);
      } catch (err) {
        failure = err instanceof ApiError ? err.message : `Could not upload “${file.name}”. Please try again.`;
        break;
      }
    }
    if (uploaded.length > 0) {
      setImages((current) => [...current, ...uploaded].slice(0, MAX_IMAGES));
      toast.success(`${uploaded.length} image${uploaded.length === 1 ? "" : "s"} uploaded.`, "Images ready");
    }
    if (failure) setUploadError(failure);
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  function removeImage(index: number) {
    setImages((current) => current.filter((_, i) => i !== index));
    setUploadError(null);
  }

  function makeCover(index: number) {
    setImages((current) => {
      const next = [...current];
      const [picked] = next.splice(index, 1);
      return [picked, ...next];
    });
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const found: Record<string, string> = {};
    if (title.trim().length < 5) found.title = "Title must be at least 5 characters.";
    if (title.trim().length > 120) found.title = "Title must be 120 characters or fewer.";
    if (description.trim().length < 20) found.description = "Description must be at least 20 characters.";
    if (description.trim().length > 3000) found.description = "Description must be 3000 characters or fewer.";
    if (!categoryId) found.categoryId = "Please choose a category.";
    const numeric = Number(price);
    if (!price.trim() || !Number.isFinite(numeric) || numeric <= 0) {
      found.price = "Enter a price greater than zero.";
    } else if (!/^\d+(\.\d{1,2})?$/.test(price.trim())) {
      found.price = "Use up to 2 decimal places, e.g. 1250 or 1250.50.";
    }
    if (location.trim().length < 2) found.location = "Enter a location (at least 2 characters).";
    if (location.trim().length > 80) found.location = "Location must be 80 characters or fewer.";
    if (images.length === 0) found.images = "Add at least one image — upload a photo or paste an image URL.";
    setFieldErrors(found);
    if (Object.keys(found).length > 0) {
      setError("Please fix the highlighted fields and try again.");
      return;
    }

    const body = {
      title: title.trim(),
      description: description.trim(),
      categoryId,
      condition,
      price: price.trim(),
      location: location.trim(),
      images,
    };

    setSaving(true);
    try {
      if (props.mode === "edit") {
        await apiFetch<{ listing: Listing }>(`/seller/listings/${props.listingId}`, {
          method: "PATCH",
          auth: "required",
          body,
        });
        toast.success("Listing updated. It was sent back to moderation and will go live once approved.", "Changes saved");
      } else {
        await apiFetch<{ listing: Listing }>("/seller/listings", { method: "POST", auth: "required", body });
        toast.success("Listing submitted. An admin will review it before it appears in search.", "Listing created");
      }
      router.push("/dashboard/seller/listings");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.details?.length) {
          const mapped: Record<string, string> = {};
          for (const detail of err.details) mapped[detail.path] = detail.message;
          setFieldErrors(mapped);
        }
      } else {
        setError("Could not save the listing. Please try again.");
      }
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="card p-6">
        <CardLoader rows={6} />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="card p-6">
        <ErrorAlert message={loadError} />
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => void load()}>
            Try again
          </Button>
          <Link href="/dashboard/seller/listings" className={buttonClasses("ghost", "md")}>
            Back to my listings
          </Link>
        </div>
      </div>
    );
  }

  const numericPrice = Number(price);

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr] xl:items-start">
      <div className="space-y-6">
        <section className="card p-6 sm:p-7">
          <h2 className="font-display text-xl font-semibold text-stone-900">Item details</h2>
          <p className="mt-1 text-sm text-stone-600">Accurate titles and descriptions help buyers find your item and reduce returns.</p>

          {error ? (
            <div className="mt-5">
              <ErrorAlert message={error} />
            </div>
          ) : null}

          <div className="mt-5 space-y-4">
            <Field
              label="Title"
              htmlFor="listing-title"
              required
              error={fieldErrors.title}
              hint={`${title.trim().length}/120 · be specific, e.g. “iPhone 13 128GB — Midnight, excellent condition”`}
            >
              <Input
                id="listing-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={120}
                required
                placeholder="What are you selling?"
              />
            </Field>

            <Field
              label="Description"
              htmlFor="listing-description"
              required
              error={fieldErrors.description}
              hint={`${description.trim().length}/3000 · include condition details, accessories, age and reason for selling.`}
            >
              <Textarea
                id="listing-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={3000}
                rows={7}
                required
                placeholder="Describe the item honestly: how it was used, any marks or faults, what's included in the box, and how you'll ship it."
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Category" htmlFor="listing-category" required error={fieldErrors.categoryId}>
                <Select
                  id="listing-category"
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                  required
                >
                  <option value="" disabled>
                    Choose a category
                  </option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                      {category.isActive === false ? " (inactive)" : ""}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Condition" htmlFor="listing-condition" required error={fieldErrors.condition}>
                <Select
                  id="listing-condition"
                  value={condition}
                  onChange={(event) => setCondition(event.target.value as ListingCondition)}
                >
                  {CONDITIONS.map((value) => (
                    <option key={value} value={value}>
                      {CONDITION_LABELS[value]}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={`Price (${currency})`} htmlFor="listing-price" required error={fieldErrors.price} hint="Buyers pay exactly this amount through Stripe.">
                <Input
                  id="listing-price"
                  inputMode="decimal"
                  value={price}
                  onChange={(event) => setPrice(event.target.value.replace(/[^\d.]/g, ""))}
                  maxLength={12}
                  required
                  placeholder="e.g. 4500"
                />
              </Field>
              <Field label="Location" htmlFor="listing-location" required error={fieldErrors.location} hint="City or area where the item is located.">
                <Input
                  id="listing-location"
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  maxLength={80}
                  required
                  placeholder="e.g. Dhanmondi, Dhaka"
                />
              </Field>
            </div>
          </div>
        </section>

        <section className="card p-6 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-stone-900">Photos</h2>
              <p className="mt-1 text-sm text-stone-600">
                Add 1–6 photos. The first photo is the cover shown in search and category pages.
              </p>
            </div>
            <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-600">
              {images.length}/{MAX_IMAGES}
            </span>
          </div>

          {fieldErrors.images ? (
            <p role="alert" className="field-error mt-3">
              {fieldErrors.images}
            </p>
          ) : null}
          {uploadError ? (
            <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900">
              {uploadError}
            </p>
          ) : null}

          {images.length > 0 ? (
            <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {images.map((url, index) => (
                <li key={`${url}-${index}`} className="group relative overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
                  <div className="aspect-[4/3]">
                    <SafeImage src={url} alt={`Listing photo ${index + 1}`} className="h-full w-full object-cover" />
                  </div>
                  {index === 0 ? (
                    <span className="absolute top-2 left-2 rounded-full bg-brand-800 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase">
                      Cover
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => makeCover(index)}
                      className="absolute bottom-2 left-2 rounded-lg bg-white/95 px-2 py-1 text-[11px] font-semibold text-stone-800 shadow-sm hover:bg-white"
                    >
                      Make cover
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    aria-label={`Remove photo ${index + 1}`}
                    className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-lg bg-white/95 text-stone-700 shadow-sm transition hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-5 rounded-xl border border-dashed border-stone-300 bg-cream px-4 py-8 text-center">
              <ImagePlus className="mx-auto h-8 w-8 text-stone-400" aria-hidden />
              <p className="mt-2 text-sm font-medium text-stone-700">No photos yet</p>
              <p className="mt-0.5 text-xs text-stone-500">Upload a photo from your device or paste an image URL below.</p>
            </div>
          )}

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <button
                type="button"
                disabled={uploading || images.length >= MAX_IMAGES}
                onClick={() => fileRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-stone-300 bg-white px-4 py-3.5 text-sm font-semibold text-stone-800 transition hover:border-brand-400 hover:bg-brand-50/40 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <UploadCloud className="h-5 w-5 text-brand-600" aria-hidden />
                {uploading ? "Uploading…" : "Upload photos from device"}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                className="sr-only"
                onChange={(event) => void onPickFiles(event.target.files)}
              />
              <p className="mt-1.5 text-xs text-stone-500">JPEG, PNG, WebP or GIF · up to 5 MB each · uploaded securely via ImgBB.</p>
            </div>
            <div>
              <label htmlFor="listing-image-url" className="field-label">
                Or paste an image URL
              </label>
              <div className="flex gap-2">
                <Input
                  id="listing-image-url"
                  type="url"
                  value={imageUrl}
                  onChange={(event) => setImageUrl(event.target.value)}
                  placeholder="https://example.com/photo.jpg"
                  maxLength={500}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      onAddUrl();
                    }
                  }}
                />
                <Button type="button" variant="outline" onClick={onAddUrl} disabled={uploading || images.length >= MAX_IMAGES}>
                  <Link2 className="h-4 w-4" aria-hidden /> Add
                </Button>
              </div>
              <p className="mt-1.5 text-xs text-stone-500">Direct links to a JPEG, PNG, WebP or GIF image.</p>
            </div>
          </div>
        </section>
      </div>

      <aside className="space-y-5 xl:sticky xl:top-24">
        <section className="card p-5">
          <h2 className="font-display text-lg font-semibold text-stone-900">Listing preview</h2>
          <div className="mt-4 overflow-hidden rounded-xl border border-stone-200">
            <div className="aspect-[4/3] bg-stone-100">
              <SafeImage src={images[0]} alt="" className="h-full w-full object-cover" />
            </div>
            <div className="p-4">
              <p className="line-clamp-2 font-display text-lg leading-snug font-semibold text-stone-900">
                {title.trim() || "Your listing title"}
              </p>
              <p className="mt-1.5 font-sans text-xl font-bold text-brand-800">
                {Number.isFinite(numericPrice) && numericPrice > 0 ? formatMoney(numericPrice, currency) : formatMoney(0, currency)}
              </p>
              <p className="mt-2 text-xs text-stone-500">
                {CONDITION_LABELS[condition]} · {location.trim() || "Location"}
              </p>
            </div>
          </div>
        </section>

        {existingStatus && props.mode === "edit" ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
            <p className="flex items-center gap-1.5 font-semibold">
              <Info className="h-4 w-4" aria-hidden /> Editing sends your listing back to review
            </p>
            <p className="mt-1.5">
              Saving changes returns the listing to <strong>pending</strong> moderation, so it will be hidden from buyers
              until an admin approves it again. Its current status is “{existingStatus}”.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-brand-200 bg-brand-50 p-4 text-xs leading-relaxed text-brand-900">
            <p className="flex items-center gap-1.5 font-semibold">
              <Info className="h-4 w-4" aria-hidden /> New listings are reviewed before going live
            </p>
            <p className="mt-1.5">
              After you submit, an admin checks the listing. You&apos;ll get a notification when it&apos;s approved or if
              changes are needed.
            </p>
          </div>
        )}

        <div className="flex flex-col gap-3">
          <Button type="submit" size="lg" loading={saving} disabled={uploading} className="w-full">
            <Save className="h-5 w-5" aria-hidden />
            {saving ? "Saving…" : props.mode === "edit" ? "Save changes" : "Submit listing for review"}
          </Button>
          <Link href="/dashboard/seller/listings" className={buttonClasses("ghost", "md", "w-full")}>
            <ArrowLeft className="h-4 w-4" aria-hidden /> Cancel
          </Link>
        </div>
      </aside>
    </form>
  );
}

/** Small helper used by the edit page header. */
export function ListingFormBackLink() {
  return (
    <Link href="/dashboard/seller/listings" className={buttonClasses("outline", "sm")}>
      <ArrowLeft className="h-4 w-4" aria-hidden /> Back to my listings
    </Link>
  );
}
