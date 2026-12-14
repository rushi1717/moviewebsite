"use client";

import { useState } from "react";
import Image from "next/image";

/**
 * Click-to-load YouTube facade. The iframe (hundreds of KB of third-party JS, cookies and
 * network requests) is only created when the visitor presses play, which keeps the page
 * fast and improves Core Web Vitals. Uses the privacy-enhanced youtube-nocookie.com domain.
 */
export function TrailerEmbed({ videoId, title }: { videoId: string; title: string }) {
  const [active, setActive] = useState(false);

  if (!/^[\w-]{6,20}$/.test(videoId)) return null;

  return (
    <div className="relative aspect-video max-w-3xl rounded-2xl overflow-hidden border border-emerald-500/25 bg-black">
      {active ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 w-full h-full"
        />
      ) : (
        <button
          type="button"
          onClick={() => setActive(true)}
          aria-label={`Play trailer: ${title}`}
          className="group absolute inset-0 w-full h-full cursor-pointer"
        >
          <Image
            src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, 768px"
            loading="lazy"
            className="object-cover opacity-80 group-hover:opacity-100 transition-opacity"
          />
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-slate-950 text-2xl shadow-[0_0_30px_rgba(16,185,129,0.5)] group-hover:scale-105 transition-transform">
              ▶
            </span>
          </span>
        </button>
      )}
    </div>
  );
}
