import type { ListingCondition, OrderStatus, PaymentStatus, SellerStatus } from "./types";

export function formatMoney(amount: number, currency = "BDT"): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
      minimumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${Number(amount).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
  }
}

export function formatMinor(minor: number, currency = "BDT"): string {
  return formatMoney((minor || 0) / 100, currency);
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function timeAgo(value: string | Date | null | undefined): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const seconds = Math.max(1, Math.floor((Date.now() - d.getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(value);
}

export const CONDITIONS: ListingCondition[] = ["new", "like-new", "used", "refurbished"];

export const CONDITION_LABELS: Record<ListingCondition, string> = {
  new: "New",
  "like-new": "Like new",
  used: "Used",
  refurbished: "Refurbished",
};

export function conditionLabel(value: string | null | undefined): string {
  if (!value) return "—";
  return CONDITION_LABELS[value as ListingCondition] || value;
}

const STATUS_LABELS: Record<string, string> = {
  // listing / moderation
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  // listing lifecycle
  sold: "Sold",
  archived: "Archived",
  // orders
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
  // payments
  paid: "Paid",
  failed: "Failed",
  // raw timeline keys
  paid_event: "Payment received",
  under_review: "Under review",
};

export function statusLabel(value: string | null | undefined): string {
  if (!value) return "—";
  return (
    STATUS_LABELS[value] ||
    value
      .split(/[_-]/)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ")
  );
}

/** Tailwind badge classes keyed by status value. */
export function statusTone(value: string | null | undefined): string {
  switch (value) {
    case "approved":
    case "paid":
    case "delivered":
    case "sold":
      return "bg-emerald-50 text-emerald-800 ring-emerald-600/20";
    case "confirmed":
      return "bg-teal-50 text-teal-800 ring-teal-600/20";
    case "shipped":
      return "bg-sky-50 text-sky-800 ring-sky-600/20";
    case "pending":
    case "under_review":
      return "bg-amber-50 text-amber-800 ring-amber-600/20";
    case "rejected":
    case "failed":
    case "cancelled":
      return "bg-rose-50 text-rose-800 ring-rose-600/20";
    case "refunded":
      return "bg-violet-50 text-violet-800 ring-violet-600/20";
    case "archived":
      return "bg-stone-100 text-stone-600 ring-stone-500/20";
    default:
      return "bg-stone-100 text-stone-700 ring-stone-500/20";
  }
}

export function sellerStatusLabel(status: SellerStatus | string | null | undefined): string {
  if (status === "approved") return "Approved seller";
  if (status === "pending") return "Pending approval";
  if (status === "rejected") return "Application not approved";
  return "Buyer account";
}

export function orderStatusTone(status: OrderStatus | string): string {
  return statusTone(status);
}

export function paymentStatusTone(status: PaymentStatus | string): string {
  return statusTone(status);
}

export function slugToTitle(slug: string): string {
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function truncate(value: string, max = 120): string {
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1).trimEnd()}…`;
}

export function classNames(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
