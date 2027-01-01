"use client";

import Image from "next/image";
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
const DEFAULT_SIZES = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw";

function isImgBbImage(src: string) {
  try {
    const url = new URL(src);
    return url.protocol === "https:" && url.hostname === "i.ibb.co";
  } catch {
    return false;
  }
}

/** Optimize trusted ImgBB images and preserve direct-URL support for other hosts. */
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
    setPrevSrc(src);
    setFailed(false);
  }

  const resolved = !src || failed ? FALLBACK : src;
  const dimensions = { width: width ?? 800, height: height ?? 600 };
  const onError = () => {
    if (!failed) setFailed(true);
  };

  // Only ImgBB is fetched by the server-side optimizer. Direct user-provided
  // URLs remain browser-loaded, avoiding both remote-host breakage and SSRF risk.
  return (
    <Image
      src={resolved}
      alt={alt}
      className={className}
      {...dimensions}
      loading={loading}
      sizes={sizes || DEFAULT_SIZES}
      unoptimized={resolved !== FALLBACK && !isImgBbImage(resolved)}
      decoding="async"
      onError={onError}
      referrerPolicy="no-referrer"
    />
  );
}
