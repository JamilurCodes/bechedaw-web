"use client";

import { useState } from "react";

type SafeImageProps = {
  src?: string | null;
  alt: string;
  className?: string;
  width?: number;
  height?: number;
  loading?: "lazy" | "eager";
  sizes?: string;
};

const FALLBACK = "/placeholder.svg";

/**
 * Plain <img> wrapper (no next/image remote-pattern configuration required)
 * with a graceful local fallback when a listing image is missing or broken.
 */
export default function SafeImage({
  src,
  alt,
  className = "",
  width,
  height,
  loading = "lazy",
  sizes,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);
  const [prevSrc, setPrevSrc] = useState<string | null | undefined>(src);
  if (prevSrc !== src) {
    // Reset the error flag when the source changes (e.g. carousel / re-render).
    setPrevSrc(src);
    setFailed(false);
  }
  const resolved = !src || failed ? FALLBACK : src;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={resolved}
      alt={alt}
      className={className}
      width={width}
      height={height}
      loading={loading}
      sizes={sizes}
      decoding="async"
      onError={() => {
        if (!failed) setFailed(true);
      }}
      referrerPolicy="no-referrer"
    />
  );
}
