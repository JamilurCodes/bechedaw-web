"use client";

import { useState } from "react";
import SafeImage from "./SafeImage";

export default function ListingGallery({ images, title }: { images: string[]; title: string }) {
  const gallery = images && images.length ? images : [""];
  const [active, setActive] = useState(0);
  const index = Math.min(active, gallery.length - 1);

  return (
    <div>
      <div className="card relative aspect-[4/3] overflow-hidden bg-stone-100">
        <SafeImage src={gallery[index]} alt={title} loading="eager" className="h-full w-full object-cover" />
      </div>
      {gallery.length > 1 ? (
        <div className="mt-3 grid grid-cols-5 gap-2.5 sm:grid-cols-6" role="tablist" aria-label="Listing images">
          {gallery.map((image, i) => (
            <button
              key={`${image}-${i}`}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Show image ${i + 1}`}
              onClick={() => setActive(i)}
              className={`aspect-square overflow-hidden rounded-xl border-2 bg-stone-100 transition ${
                i === index ? "border-brand-600 ring-2 ring-brand-500/20" : "border-transparent opacity-80 hover:opacity-100"
              }`}
            >
              <SafeImage src={image} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
