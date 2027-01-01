import Link from "next/link";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { ChevronLeft, ChevronRight, Inbox } from "lucide-react";
import { statusLabel, statusTone, classNames } from "@/lib/format";
import type { PageMeta } from "@/lib/types";

/* --------------------------------- Button -------------------------------- */

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "accent";
type Size = "sm" | "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-brand-700 text-white hover:bg-brand-800 focus-visible:ring-brand-500 shadow-sm disabled:bg-brand-700/60",
  secondary:
    "bg-brand-50 text-brand-800 hover:bg-brand-100 focus-visible:ring-brand-500 disabled:bg-brand-50/60",
  outline:
    "border border-stone-300 bg-white text-stone-800 hover:border-stone-400 hover:bg-stone-50 focus-visible:ring-brand-500 disabled:text-stone-400",
  ghost: "text-stone-700 hover:bg-stone-100 focus-visible:ring-brand-500 disabled:text-stone-400",
  danger:
    "bg-rose-600 text-white hover:bg-rose-700 focus-visible:ring-rose-500 shadow-sm disabled:bg-rose-600/60",
  accent:
    "bg-accent-400 text-brand-950 hover:bg-accent-300 focus-visible:ring-accent-500 shadow-sm disabled:bg-accent-400/60 font-semibold",
};

const SIZES: Record<Size, string> = {
  sm: "h-8 gap-1.5 rounded-lg px-3 text-xs",
  md: "h-10 gap-2 rounded-xl px-4 text-sm",
  lg: "h-12 gap-2 rounded-xl px-6 text-base",
};

export function buttonClasses(variant: Variant = "primary", size: Size = "md", extra = ""): string {
  return classNames(
    "inline-flex items-center justify-center font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70",
    VARIANTS[variant],
    SIZES[size],
    extra,
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
};

export function Button({ variant = "primary", size = "md", loading = false, disabled, className, children, ...rest }: ButtonProps) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={buttonClasses(variant, size, className)}
      aria-busy={loading || undefined}
    >
      {loading ? <Spinner className="h-4 w-4" /> : null}
      {children}
    </button>
  );
}

/* --------------------------------- Inputs -------------------------------- */

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...rest} className={classNames("field-input", className)} />;
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...rest} className={classNames("field-input min-h-24", className)} />;
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...rest} className={classNames("field-input appearance-none bg-no-repeat pr-9", className)}>
      {children}
    </select>
  );
}

export function Field({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  error?: string | null;
  hint?: ReactNode;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="field-label">
        {label}
        {required ? <span className="ml-0.5 text-rose-600">*</span> : null}
      </label>
      {children}
      {hint ? (
        <p id={htmlFor ? `${htmlFor}-hint` : undefined} className="mt-1.5 text-xs text-stone-500">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={htmlFor ? `${htmlFor}-error` : undefined} role="alert" className="field-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/* --------------------------------- Badges -------------------------------- */

export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={classNames(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap",
        className || "bg-stone-100 text-stone-700 ring-stone-500/20",
      )}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string | null | undefined }) {
  return <Badge className={statusTone(status)}>{statusLabel(status)}</Badge>;
}

/* --------------------------------- Alerts -------------------------------- */

const ALERT_TONES = {
  info: "border-brand-200 bg-brand-50 text-brand-900",
  success: "border-emerald-200 bg-emerald-50 text-emerald-900",
  warning: "border-amber-200 bg-amber-50 text-amber-900",
  error: "border-rose-200 bg-rose-50 text-rose-900",
} as const;

export function Alert({
  tone = "info",
  title,
  children,
  action,
  className,
}: {
  tone?: keyof typeof ALERT_TONES;
  title?: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={classNames("flex flex-col gap-3 rounded-xl border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between", ALERT_TONES[tone], className)}
    >
      <div className="min-w-0">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className={title ? "mt-0.5 opacity-90" : "opacity-90"}>{children}</div> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

/* -------------------------------- Spinners ------------------------------- */

export function Spinner({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={classNames("animate-spin", className)} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-20" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function PageLoader({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-stone-500" role="status">
      <Spinner className="h-7 w-7 text-brand-600" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function CardLoader({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-16 animate-pulse rounded-xl bg-stone-200/70" />
      ))}
    </div>
  );
}

/* ------------------------------ Empty states ----------------------------- */

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={classNames("flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white/60 px-6 py-12 text-center", className)}>
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-700">
        {icon || <Inbox className="h-6 w-6" aria-hidden />}
      </div>
      <h3 className="font-display text-lg font-semibold text-stone-900">{title}</h3>
      {description ? <p className="mt-1 max-w-md text-sm text-stone-600">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

/* ------------------------------- Pagination ------------------------------ */

export function Pagination({
  meta,
  buildHref,
  className,
}: {
  meta: PageMeta;
  buildHref: (page: number) => string;
  className?: string;
}) {
  if (!meta || meta.totalPages <= 1) return null;
  const pages: Array<number | "…"> = [];
  const current = meta.page;
  const total = meta.totalPages;
  const push = (n: number | "…") => {
    if (pages[pages.length - 1] !== n) pages.push(n);
  };
  for (let p = 1; p <= total; p += 1) {
    if (p === 1 || p === total || Math.abs(p - current) <= 1) push(p);
    else push("…");
  }

  return (
    <nav className={classNames("flex flex-wrap items-center justify-between gap-3", className)} aria-label="Pagination">
      <p className="text-sm text-stone-600">
        Page <span className="font-semibold text-stone-900">{meta.page}</span> of{" "}
        <span className="font-semibold text-stone-900">{meta.totalPages}</span> · {meta.total.toLocaleString("en-US")} result
        {meta.total === 1 ? "" : "s"}
      </p>
      <div className="flex items-center gap-1">
        {meta.hasPrev ? (
          <Link href={buildHref(current - 1)} className={buttonClasses("outline", "sm")} aria-label="Previous page">
            <ChevronLeft className="h-4 w-4" aria-hidden /> Prev
          </Link>
        ) : (
          <span className={buttonClasses("outline", "sm", "pointer-events-none opacity-50")}>
            <ChevronLeft className="h-4 w-4" aria-hidden /> Prev
          </span>
        )}
        {pages.map((p, index) =>
          p === "…" ? (
            <span key={`gap-${index}`} className="px-2 text-sm text-stone-400">
              …
            </span>
          ) : (
            <Link
              key={p}
              href={buildHref(p)}
              aria-current={p === current ? "page" : undefined}
              className={classNames(
                "inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-medium transition",
                p === current ? "bg-brand-700 text-white" : "text-stone-700 hover:bg-stone-100",
              )}
            >
              {p}
            </Link>
          ),
        )}
        {meta.hasNext ? (
          <Link href={buildHref(current + 1)} className={buttonClasses("outline", "sm")} aria-label="Next page">
            Next <ChevronRight className="h-4 w-4" aria-hidden />
          </Link>
        ) : (
          <span className={buttonClasses("outline", "sm", "pointer-events-none opacity-50")}>
            Next <ChevronRight className="h-4 w-4" aria-hidden />
          </span>
        )}
      </div>
    </nav>
  );
}

/* ------------------------------- Tone maps ------------------------------- */

export function ErrorAlert({ message }: { message: string | null | undefined }) {
  if (!message) return null;
  return (
    <Alert tone="error" className="mb-4">
      {message}
    </Alert>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  align = "left",
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  align?: "left" | "center";
}) {
  return (
    <div
      className={classNames(
        "mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        align === "center" && "sm:flex-col sm:items-center sm:text-center",
      )}
    >
      <div className={classNames("max-w-2xl", align === "center" && "mx-auto")}>
        {eyebrow ? (
          <p className="mb-2 text-xs font-semibold tracking-[0.18em] text-brand-700 uppercase">{eyebrow}</p>
        ) : null}
        <h2 className="font-display text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">{title}</h2>
        {description ? <p className="mt-3 text-base leading-relaxed text-stone-600">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
