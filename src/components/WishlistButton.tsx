"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { useSession } from "@/lib/auth-client";
import { ApiError, apiFetch } from "@/lib/api";
import { useToast } from "./toast";

export default function WishlistButton({
  listingId,
  variant = "button",
  onChange,
}: {
  listingId: string;
  variant?: "button" | "icon";
  onChange?: (saved: boolean) => void;
}) {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const toast = useToast();
  const signedIn = Boolean(session?.user);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [checked, setChecked] = useState(false);
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    if (isPending) return;
    let cancelled = false;
    if (!signedIn) {
      const timer = window.setTimeout(() => {
        if (cancelled) return;
        setSaved(false);
        setChecked(true);
      }, 0);
      return () => {
        cancelled = true;
        window.clearTimeout(timer);
      };
    }
    apiFetch<{ items: Array<{ id: string }>; count: number }>("/wishlist", { auth: "required" })
      .then((data) => {
        if (cancelled) return;
        setSaved(data.items.some((item) => item.id === listingId));
        setCount(data.count);
        setChecked(true);
      })
      .catch(() => {
        if (!cancelled) setChecked(true);
      });
    return () => {
      cancelled = true;
    };
  }, [listingId, signedIn, isPending]);

  async function toggle() {
    if (busy) return;
    if (!signedIn) {
      router.push(`/login?next=${encodeURIComponent(`/listings/${listingId}`)}`);
      return;
    }
    setBusy(true);
    try {
      if (saved) {
        const result = await apiFetch<{ removed: boolean; count: number }>(`/wishlist/${listingId}`, {
          method: "DELETE",
          auth: "required",
        });
        setSaved(false);
        setCount(result.count);
        onChange?.(false);
        toast.info("Removed from your wishlist.");
      } else {
        const result = await apiFetch<{ added: boolean; count: number }>(`/wishlist/${listingId}`, {
          method: "POST",
          auth: "required",
          body: {},
        });
        setSaved(true);
        setCount(result.count);
        onChange?.(true);
        toast.success("Saved to your wishlist.");
      }
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.status === 401
            ? "Please sign in again to update your wishlist."
            : error.message
          : "Could not update your wishlist. Please try again.";
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  const label = saved ? "Saved to wishlist" : "Save to wishlist";

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={toggle}
        disabled={busy || !checked}
        aria-pressed={saved}
        aria-label={label}
        title={label}
        className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border transition disabled:opacity-60 ${
          saved
            ? "border-rose-200 bg-rose-50 text-rose-600"
            : "border-stone-300 bg-white text-stone-600 hover:border-rose-200 hover:text-rose-600"
        }`}
      >
        <Heart className={`h-5 w-5 ${saved ? "fill-current" : ""}`} aria-hidden />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy || !checked}
      aria-pressed={saved}
      className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border px-4 text-sm font-medium transition disabled:opacity-60 ${
        saved
          ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
          : "border-stone-300 bg-white text-stone-800 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
      }`}
    >
      <Heart className={`h-4 w-4 ${saved ? "fill-current" : ""}`} aria-hidden />
      {saved ? "Saved to wishlist" : "Save to wishlist"}
      {count !== null && saved ? <span className="text-xs opacity-70">({count})</span> : null}
    </button>
  );
}
