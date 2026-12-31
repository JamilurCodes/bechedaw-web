"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Heart, RefreshCw, Trash2 } from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api";
import type { Listing } from "@/lib/types";
import ListingCard from "./ListingCard";
import { buttonClasses, Button, CardLoader, EmptyState, ErrorAlert } from "./ui";
import { useToast } from "./toast";

export default function WishlistPanel() {
  const toast = useToast();
  const [items, setItems] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ items: Listing[]; count: number }>("/wishlist", { auth: "required" });
      setItems(Array.isArray(data.items) ? data.items : []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load your wishlist. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function remove(listing: Listing) {
    setRemoving(listing.id);
    setError(null);
    try {
      await apiFetch(`/wishlist/${listing.id}`, { method: "DELETE", auth: "required" });
      setItems((current) => current.filter((item) => item.id !== listing.id));
      toast.success(`Removed “${listing.title}” from your wishlist.`, "Wishlist updated");
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Could not remove that item. Please try again.";
      setError(message);
      toast.error(message);
    } finally {
      setRemoving(null);
    }
  }

  if (loading) {
    return (
      <div className="card p-6">
        <CardLoader rows={3} />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<Heart className="h-6 w-6" aria-hidden />}
        title="Your wishlist is empty"
        description="Tap the heart on any listing to save it here and come back to it later."
        action={
          <Link href="/listings" className={buttonClasses("primary", "md")}>
            Browse listings
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <ErrorAlert message={error} />
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-stone-600">
          <span className="font-semibold text-stone-900">{items.length}</span> saved item{items.length === 1 ? "" : "s"}
        </p>
        <Button variant="ghost" size="sm" onClick={() => void load()}>
          <RefreshCw className="h-4 w-4" aria-hidden /> Refresh
        </Button>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((listing) => (
          <div key={listing.id} className="flex flex-col gap-2">
            <ListingCard listing={listing} />
            <Button
              variant="outline"
              size="sm"
              className="w-full text-rose-700 hover:border-rose-200 hover:bg-rose-50"
              loading={removing === listing.id}
              onClick={() => void remove(listing)}
            >
              <Trash2 className="h-4 w-4" aria-hidden /> Remove from wishlist
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
