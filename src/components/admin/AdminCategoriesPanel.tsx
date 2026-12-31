"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { FolderTree, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api";
import type { Category } from "@/lib/types";
import Modal from "../Modal";
import SafeImage from "../SafeImage";
import { Badge, Button, EmptyState, ErrorAlert, Field, Input, Textarea } from "../ui";
import { useToast } from "../toast";

type Draft = {
  id: string | null;
  name: string;
  slug: string;
  description: string;
  image: string;
  isActive: boolean;
};

const EMPTY_DRAFT: Draft = { id: null, name: "", slug: "", description: "", image: "", isActive: true };

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export default function AdminCategoriesPanel() {
  const toast = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [draft, setDraft] = useState<Draft | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [deleting, setDeleting] = useState<Category | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ categories: Category[] }>("/admin/categories", { auth: "required" });
      setCategories(Array.isArray(data.categories) ? data.categories : []);
    } catch (err) {
      setCategories([]);
      setError(err instanceof ApiError ? err.message : "Could not load categories. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load, reloadKey]);

  function openCreate() {
    setDraft({ ...EMPTY_DRAFT });
    setSlugTouched(false);
    setFormError(null);
    setFieldErrors({});
  }

  function openEdit(category: Category) {
    setDraft({
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description || "",
      image: category.image || "",
      isActive: category.isActive !== false,
    });
    setSlugTouched(true);
    setFormError(null);
    setFieldErrors({});
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    setFormError(null);
    const found: Record<string, string> = {};
    if (draft.name.trim().length < 2) found.name = "Name must be at least 2 characters.";
    const slug = draft.id ? draft.slug.trim() : toSlug(draft.slug || draft.name);
    if (slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      found.slug = "Use lowercase letters, numbers and single hyphens only.";
    }
    if (draft.image.trim() && !/^https?:\/\/.+/i.test(draft.image.trim())) {
      found.image = "Image URL must start with http:// or https://.";
    }
    if (draft.description.trim().length > 300) found.description = "Description must be 300 characters or fewer.";
    setFieldErrors(found);
    if (Object.keys(found).length > 0) return;

    const body: Record<string, unknown> = {
      name: draft.name.trim(),
      description: draft.description.trim(),
      image: draft.image.trim(),
      isActive: draft.isActive,
    };
    if (slug) body.slug = slug;

    setSaving(true);
    try {
      if (draft.id) {
        await apiFetch<{ category: Category }>(`/admin/categories/${draft.id}`, {
          method: "PATCH",
          auth: "required",
          body,
        });
        toast.success(`“${draft.name.trim()}” was updated.`, "Category saved");
      } else {
        await apiFetch<{ category: Category }>("/admin/categories", { method: "POST", auth: "required", body });
        toast.success(`“${draft.name.trim()}” was added to the marketplace.`, "Category created");
      }
      setDraft(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Could not save this category. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    setDeleteError(null);
    try {
      await apiFetch(`/admin/categories/${deleting.id}`, { method: "DELETE", auth: "required" });
      toast.success(`“${deleting.name}” was deleted.`, "Category removed");
      setDeleting(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      setDeleteError(
        err instanceof ApiError
          ? err.code === "CATEGORY_IN_USE"
            ? "This category still has listings assigned to it. Move or remove those listings before deleting it, or deactivate it instead."
            : err.message
          : "Could not delete this category. Please try again.",
      );
    } finally {
      setDeleteBusy(false);
    }
  }

  const activeCount = categories.filter((c) => c.isActive !== false).length;

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <p className="text-sm text-stone-600">
          <strong className="text-stone-900">{categories.length}</strong> categories ·{" "}
          <strong className="text-stone-900">{activeCount}</strong> active · active categories appear on the home page,
          navigation and listing form.
        </p>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => setReloadKey((key) => key + 1)} loading={loading}>
            <RefreshCw className="h-4 w-4" aria-hidden /> Refresh
          </Button>
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden /> New category
          </Button>
        </div>
      </div>

      <ErrorAlert message={error} />

      {loading && categories.length === 0 ? (
        <div className="card space-y-3 p-5" aria-hidden>
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="h-16 animate-pulse rounded-xl bg-stone-100" />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <EmptyState
          icon={<FolderTree className="h-6 w-6" aria-hidden />}
          title="No categories yet"
          description="Create categories such as Phones, Laptops or Furniture so sellers can classify their listings."
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" aria-hidden /> Create the first category
            </Button>
          }
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className={`w-full min-w-[780px] text-left text-sm ${loading ? "opacity-60" : ""}`}>
              <thead className="border-b border-stone-100 bg-cream/70 text-xs tracking-wide text-stone-500 uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Category</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Slug</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Listings</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Visibility</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {categories.map((category) => (
                  <tr key={category.id} className="transition hover:bg-cream/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-stone-100">
                          <SafeImage src={category.image} alt="" className="h-full w-full object-cover" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-stone-900">{category.name}</p>
                          {category.description ? (
                            <p className="line-clamp-1 max-w-72 text-xs text-stone-500">{category.description}</p>
                          ) : null}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <code className="rounded bg-stone-100 px-1.5 py-0.5 text-xs text-stone-700">/{category.slug}</code>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/dashboard/admin/listings?category=${encodeURIComponent(category.slug)}`}
                        className="font-semibold text-brand-700 hover:underline"
                      >
                        {category.listingCount ?? 0}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      {category.isActive !== false ? (
                        <Badge className="bg-emerald-50 text-emerald-800 ring-emerald-500/20">Active</Badge>
                      ) : (
                        <Badge className="bg-stone-100 text-stone-600 ring-stone-400/30">Hidden</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(category)}>
                          <Pencil className="h-3.5 w-3.5" aria-hidden /> Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-rose-700 hover:bg-rose-50"
                          onClick={() => {
                            setDeleteError(null);
                            setDeleting(category);
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden /> Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(draft)}
        onClose={() => (saving ? undefined : setDraft(null))}
        title={draft?.id ? "Edit category" : "New category"}
        description={
          draft?.id
            ? "Update how this category appears across the marketplace."
            : "Add a category buyers can browse and sellers can choose when listing an item."
        }
        size="md"
        footer={
          <>
            <Button variant="ghost" disabled={saving} onClick={() => setDraft(null)}>
              Cancel
            </Button>
            <Button type="submit" form="category-form" loading={saving}>
              {draft?.id ? "Save changes" : "Create category"}
            </Button>
          </>
        }
      >
        {draft ? (
          <form id="category-form" onSubmit={submit} noValidate className="space-y-4">
            {formError ? <ErrorAlert message={formError} /> : null}
            <Field label="Name" htmlFor="category-name" required error={fieldErrors.name}>
              <Input
                id="category-name"
                value={draft.name}
                maxLength={60}
                required
                placeholder="e.g. Phones & Tablets"
                onChange={(event) => {
                  const name = event.target.value;
                  setDraft((current) =>
                    current
                      ? {
                          ...current,
                          name,
                          slug: current.id || slugTouched ? current.slug : toSlug(name),
                        }
                      : current,
                  );
                }}
              />
            </Field>
            <Field
              label="Slug"
              htmlFor="category-slug"
              error={fieldErrors.slug}
              hint={draft.id ? "Changing the slug changes the category URL and may break existing links." : "Used in the category URL. Leave as generated or customise it."}
            >
              <Input
                id="category-slug"
                value={draft.slug}
                maxLength={60}
                placeholder="phones-tablets"
                onChange={(event) => {
                  setSlugTouched(true);
                  setDraft((current) => (current ? { ...current, slug: event.target.value.toLowerCase() } : current));
                }}
              />
            </Field>
            <Field label="Description" htmlFor="category-description" error={fieldErrors.description} hint={`${draft.description.length}/300`}>
              <Textarea
                id="category-description"
                value={draft.description}
                rows={2}
                maxLength={300}
                placeholder="Short description shown on the category page."
                onChange={(event) => setDraft((current) => (current ? { ...current, description: event.target.value } : current))}
              />
            </Field>
            <Field label="Cover image URL" htmlFor="category-image" error={fieldErrors.image} hint="Optional direct link to a JPEG, PNG or WebP image.">
              <Input
                id="category-image"
                type="url"
                value={draft.image}
                maxLength={500}
                placeholder="https://images.unsplash.com/..."
                onChange={(event) => setDraft((current) => (current ? { ...current, image: event.target.value } : current))}
              />
            </Field>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-stone-200 bg-cream/60 px-3.5 py-3">
              <input
                type="checkbox"
                checked={draft.isActive}
                onChange={(event) => setDraft((current) => (current ? { ...current, isActive: event.target.checked } : current))}
                className="mt-0.5 h-4 w-4 rounded border-stone-300 text-brand-700 focus:ring-brand-500"
              />
              <span className="text-sm">
                <span className="font-semibold text-stone-900">Active</span>
                <span className="mt-0.5 block text-xs text-stone-600">
                  Hidden categories stay attached to existing listings but disappear from the home page, Categories page and
                  the create-listing picker.
                </span>
              </span>
            </label>
          </form>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(deleting)}
        onClose={() => (deleteBusy ? undefined : setDeleting(null))}
        title="Delete this category?"
        description="Categories that still have listings attached cannot be deleted — hide them instead."
        size="sm"
        footer={
          <>
            <Button variant="ghost" disabled={deleteBusy} onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button variant="danger" loading={deleteBusy} onClick={() => void confirmDelete()}>
              Delete category
            </Button>
          </>
        }
      >
        <p className="text-sm text-stone-600">
          <strong className="text-stone-900">{deleting?.name}</strong> currently has{" "}
          <strong className="text-stone-900">{deleting?.listingCount ?? 0}</strong> listing
          {(deleting?.listingCount ?? 0) === 1 ? "" : "s"} attached. This action cannot be undone.
        </p>
        {deleteError ? (
          <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900">
            {deleteError}
          </p>
        ) : null}
      </Modal>
    </div>
  );
}
