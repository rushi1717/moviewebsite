"use client";

import { useEffect, useRef, useState } from "react";
import Image, { type ImageProps } from "next/image";

interface SmartImageProps
  extends Omit<ImageProps, "src" | "onLoad" | "onError"> {
  src: string | null | undefined;
  fallbackLabel?: string;
  containerClassName?: string;
}

export function SmartImage({
  src,
  alt,
  fallbackLabel = "FlickVerse",
  containerClassName = "",
  className = "",
  ...props
}: SmartImageProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setErrored(false);

    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [src]);

  const showPlaceholder = !src || errored || !loaded;

  return (
    <div
      className={`overflow-hidden bg-[#091315] ${
        showPlaceholder ? "cv-shimmer" : ""
      } ${containerClassName}`}
    >
      {src && !errored ? (
        <Image
          ref={imgRef}
          {...props}
          src={src}
          alt={alt}
          onLoad={() => setLoaded(true)}
          onError={() => {
            setErrored(true);
            setLoaded(true);
          }}
          className={`transition-opacity duration-300 ease-out ${
            loaded ? "opacity-100" : "opacity-0"
          } ${className}`}
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center p-2 text-center">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400/60">
            {fallbackLabel}
          </span>
        </div>
      )}
    </div>
  );
}