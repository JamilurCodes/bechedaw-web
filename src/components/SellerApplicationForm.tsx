"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { BadgeCheck, Clock, FileText, ShieldCheck, UploadCloud, XCircle } from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { SellerApplication, UploadedDocument } from "@/lib/types";
import { Button, CardLoader, ErrorAlert, Field, Input, StatusBadge, Textarea } from "./ui";
import { useToast } from "./toast";

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

export default function SellerApplicationForm({ defaultName }: { defaultName?: string }) {
  const toast = useToast();
  const [application, setApplication] = useState<SellerApplication | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [businessName, setBusinessName] = useState("");
  const [businessDescription, setBusinessDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [phase, setPhase] = useState<"idle" | "uploading" | "submitting">("idle");
  const fileInput = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await apiFetch<{ application: SellerApplication | null }>("/seller-applications/me", {
        auth: "required",
      });
      setApplication(data.application);
      setShowForm(!data.application || data.application.status === "rejected");
      if (data.application) setBusinessName(data.application.businessName || "");
    } catch (error) {
      setLoadError(error instanceof ApiError ? error.message : "Could not load your application status.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  function onPickFile(next: File | null) {
    setFileError(null);
    if (!next) {
      setFile(null);
      return;
    }
    if (!ACCEPTED.includes(next.type)) {
      setFileError("Unsupported file type. Upload a PDF, JPEG, PNG or WebP file.");
      setFile(null);
      return;
    }
    if (next.size > MAX_BYTES) {
      setFileError("That file is larger than 5 MB. Please choose a smaller document.");
      setFile(null);
      return;
    }
    setFile(next);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    if (businessName.trim().length < 2) return setFormError("Business name must be at least 2 characters.");
    if (businessDescription.trim().length < 20) {
      return setFormError("Please describe your business in at least 20 characters.");
    }
    if (!file) return setFormError("Please attach a verification document (PDF or image, up to 5 MB).");

    try {
      setPhase("uploading");
      const formData = new FormData();
      formData.append("document", file);
      const uploaded = await apiFetch<{ document: UploadedDocument }>("/uploads/document", {
        method: "POST",
        auth: "required",
        body: formData,
      });

      setPhase("submitting");
      const result = await apiFetch<{ application: SellerApplication }>("/seller-applications", {
        method: "POST",
        auth: "required",
        body: {
          businessName: businessName.trim(),
          businessDescription: businessDescription.trim(),
          documentId: uploaded.document.documentId,
        },
      });
      setApplication(result.application);
      setFile(null);
      if (fileInput.current) fileInput.current.value = "";
      setShowForm(false);
      toast.success("Your application is now pending review. We'll notify you once an admin decides.", "Application submitted");
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.status === 401
            ? "Your session needs a refresh. Please sign out and sign in again, then retry — your details are still here."
            : error.message
          : "Could not submit your application. Please try again.";
      setFormError(message);
      toast.error(message);
    } finally {
      setPhase("idle");
    }
    return undefined;
  }

  if (loading) {
    return (
      <div className="card p-6">
        <CardLoader rows={4} />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="card p-6">
        <ErrorAlert message={loadError} />
        <Button variant="outline" onClick={() => void load()}>
          Try again
        </Button>
      </div>
    );
  }

  const pending = application?.status === "pending";
  const rejected = application?.status === "rejected";
  const busy = phase !== "idle";

  return (
    <div className="space-y-6">
      {application ? (
        <section className="card p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                  pending ? "bg-amber-50 text-amber-700" : rejected ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"
                }`}
              >
                {pending ? (
                  <Clock className="h-5 w-5" aria-hidden />
                ) : rejected ? (
                  <XCircle className="h-5 w-5" aria-hidden />
                ) : (
                  <BadgeCheck className="h-5 w-5" aria-hidden />
                )}
              </span>
              <div>
                <h2 className="font-display text-xl font-semibold text-stone-900">
                  {pending
                    ? "Your application is waiting for review"
                    : rejected
                      ? "Your previous application wasn't approved"
                      : "Your seller application was approved"}
                </h2>
                <p className="mt-1 text-sm text-stone-600">
                  Submitted {formatDateTime(application.createdAt)} · <StatusBadge status={application.status} />
                </p>
              </div>
            </div>
          </div>

          {pending ? (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900">
              An administrator will review your business details and document. This usually takes 1–2 business days.
              You&apos;ll receive a notification here and an email (when email delivery is configured) once a decision is
              made. In the meantime you can keep shopping as a buyer.
            </div>
          ) : null}
          {rejected ? (
            <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-relaxed text-rose-900">
              <p className="font-semibold">Reason from the reviewer</p>
              <p className="mt-1">{application.reviewNote || "No reason was recorded. Please contact support."}</p>
              <p className="mt-2 text-rose-800/80">
                You can update your details and submit a new application below.
              </p>
            </div>
          ) : null}

          <dl className="mt-5 grid gap-3 border-t border-stone-100 pt-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium tracking-wide text-stone-500 uppercase">Business name</dt>
              <dd className="mt-0.5 font-medium text-stone-900">{application.businessName}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium tracking-wide text-stone-500 uppercase">Verification document</dt>
              <dd className="mt-0.5 flex items-center gap-1.5 text-stone-800">
                <FileText className="h-4 w-4 text-stone-400" aria-hidden />
                {application.document?.name || "Uploaded"} — visible only to admins
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-medium tracking-wide text-stone-500 uppercase">Business description</dt>
              <dd className="mt-0.5 leading-relaxed text-stone-700">{application.businessDescription}</dd>
            </div>
          </dl>

          {pending ? (
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/dashboard/user" className="text-sm font-semibold text-brand-700 hover:underline">
                Back to my dashboard
              </Link>
              <Link href="/listings" className="text-sm font-semibold text-brand-700 hover:underline">
                Browse listings
              </Link>
            </div>
          ) : null}
          {rejected && !showForm ? (
            <Button className="mt-5" onClick={() => setShowForm(true)}>
              Submit a new application
            </Button>
          ) : null}
        </section>
      ) : null}

      {showForm ? (
        <form onSubmit={onSubmit} className="card p-6 sm:p-8" noValidate>
          <h2 className="font-display text-2xl font-semibold text-stone-900">
            {rejected ? "Submit an updated application" : "Tell us about your business"}
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            {defaultName ? `Applying as ${defaultName}. ` : ""}All information is reviewed privately by administrators.
          </p>

          {formError ? (
            <div className="mt-5">
              <ErrorAlert message={formError} />
            </div>
          ) : null}

          <div className="mt-5 space-y-4">
            <Field
              label="Business or shop name"
              htmlFor="seller-business-name"
              required
              hint="This is the name buyers will see on your listings."
            >
              <Input
                id="seller-business-name"
                value={businessName}
                onChange={(event) => setBusinessName(event.target.value)}
                minLength={2}
                maxLength={80}
                required
                placeholder="e.g. Ayesha's Vintage Corner"
              />
            </Field>
            <Field
              label="What do you sell?"
              htmlFor="seller-description"
              required
              hint={`${businessDescription.trim().length}/1000 characters · at least 20`}
            >
              <Textarea
                id="seller-description"
                value={businessDescription}
                onChange={(event) => setBusinessDescription(event.target.value)}
                minLength={20}
                maxLength={1000}
                rows={5}
                required
                placeholder="Describe the kinds of pre-owned goods you plan to list, where you source them, and how you handle shipping."
              />
            </Field>

            <div>
              <p className="field-label">
                Verification document<span className="ml-0.5 text-rose-600">*</span>
              </p>
              <label
                htmlFor="seller-document"
                className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-stone-300 bg-cream px-4 py-7 text-center transition hover:border-brand-400 hover:bg-brand-50/50"
              >
                <UploadCloud className="h-8 w-8 text-brand-600" aria-hidden />
                <span className="mt-2 text-sm font-semibold text-stone-800">
                  {file ? file.name : "Choose a file to upload"}
                </span>
                <span className="mt-1 text-xs text-stone-500">
                  {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB ready to upload` : "PDF, JPEG, PNG or WebP · up to 5 MB"}
                </span>
                <input
                  ref={fileInput}
                  id="seller-document"
                  type="file"
                  className="sr-only"
                  accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                  onChange={(event) => onPickFile(event.target.files?.[0] || null)}
                />
              </label>
              {fileError ? (
                <p role="alert" className="field-error">
                  {fileError}
                </p>
              ) : null}
              <p className="mt-2 flex items-start gap-1.5 text-xs text-stone-500">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" aria-hidden />
                NID, trade licence or other business registration. Stored privately outside the public web root and
                streamed only to authorized admins.
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button type="submit" size="lg" loading={busy}>
              {phase === "uploading" ? "Uploading document…" : phase === "submitting" ? "Submitting application…" : "Submit application"}
            </Button>
            {rejected ? (
              <Button type="button" variant="ghost" disabled={busy} onClick={() => setShowForm(false)}>
                Cancel
              </Button>
            ) : null}
          </div>
          <p className="mt-3 text-xs text-stone-500">
            By applying you confirm the details are accurate and agree to the{" "}
            <Link href="/terms" className="text-brand-700 underline">
              marketplace rules
            </Link>
            .
          </p>
        </form>
      ) : null}
    </div>
  );
}
