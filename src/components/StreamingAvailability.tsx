"use client";

import { useState } from "react";
import Image from "next/image";
import type { RegionWatchProviders } from "@/lib/tmdb";
import { getImageUrl } from "@/lib/image";

interface Props {
  movieTitle: string;
  releaseDate: string;
  status: string;
  region: string;
  providers: RegionWatchProviders | null;
}

export function StreamingAvailability({
  movieTitle,
  releaseDate,
  status,
  region,
  providers,
}: Props) {
  const [alertEnabled, setAlertEnabled] = useState(false);

  const streaming = [
    ...(providers?.flatrate || []),
    ...(providers?.free || []),
    ...(providers?.ads || []),
  ];
  const transactional = [...(providers?.rent || []), ...(providers?.buy || [])];
  const hasAnyProvider = streaming.length > 0 || transactional.length > 0;

  if (hasAnyProvider) {
    return (
      <section
        aria-label="Streaming Platforms"
        className="rounded-2xl bg-[#091112]/90 border border-emerald-500/20 p-5"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-emerald-300">
            Where to Watch ({region})
          </h2>
          {providers?.link && (
            <a
              href={providers.link}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-cyan-400 hover:underline"
            >
              Official Watch Links ↗
            </a>
          )}
        </div>

        {streaming.length > 0 && (
          <div className="mb-4">
            <p className="text-xs text-slate-400 mb-2.5">
              Subscription & Free Ad-Supported Streaming
            </p>
            <div className="flex flex-wrap gap-3">
              {streaming.map((p) => {
                const logo = getImageUrl(p.logo_path, "w185");
                return (
                  <div
                    key={p.provider_id}
                    className="flex items-center gap-2.5 rounded-xl bg-[#0e1b1d] border border-emerald-500/25 px-3 py-2"
                  >
                    {logo && (
                      <Image
                        src={logo}
                        alt={p.provider_name}
                        width={32}
                        height={32}
                        className="rounded-lg"
                      />
                    )}
                    <span className="text-sm font-medium text-slate-100">
                      {p.provider_name}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {transactional.length > 0 && (
          <div>
            <p className="text-xs text-slate-400 mb-2.5">
              Digital Rent & 4K Buy
            </p>
            <div className="flex flex-wrap gap-3">
              {transactional.map((p, idx) => {
                const logo = getImageUrl(p.logo_path, "w185");
                return (
                  <div
                    key={`vod-${idx}-${p.provider_id}`}
                    className="flex items-center gap-2.5 rounded-xl bg-[#0b1517] border border-cyan-500/20 px-3 py-2"
                  >
                    {logo && (
                      <Image
                        src={logo}
                        alt={p.provider_name}
                        width={28}
                        height={28}
                        className="rounded-md"
                      />
                    )}
                    <span className="text-xs font-medium text-slate-200">
                      {p.provider_name}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    );
  }

  const isInTheaters = status === "Released";

  return (
    <section
      aria-label="Release Window Pipeline"
      className="rounded-2xl bg-gradient-to-br from-[#091315] to-[#060c0d] border border-emerald-500/25 p-5 space-y-5"
    >
      <div className="grid grid-cols-3 gap-2 items-center">
        <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/50 p-3 text-center">
          <div className="mx-auto mb-1.5 h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#10b981]" />
          <p className="text-xs font-semibold text-emerald-300">
            {isInTheaters ? "In Theaters" : "Upcoming"}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {releaseDate || "TBA"}
          </p>
        </div>

        <div className="rounded-xl bg-[#0c1719] border border-slate-700/60 p-3 text-center">
          <div className="mx-auto mb-1.5 h-2.5 w-2.5 rounded-full bg-cyan-400/50" />
          <p className="text-xs font-semibold text-slate-200">Digital VOD</p>
          <p className="text-[11px] text-slate-400 mt-0.5">4K / Rent Window</p>
        </div>

        <div className="rounded-xl bg-[#0c1719] border border-slate-700/60 p-3 text-center">
          <div className="mx-auto mb-1.5 h-2.5 w-2.5 rounded-full bg-slate-600" />
          <p className="text-xs font-semibold text-slate-200">OTT Premiere</p>
          <p className="text-[11px] text-slate-400 mt-0.5">SVOD Drop</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 rounded-xl border border-dashed border-emerald-500/35 bg-[#070f10] p-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 font-mono text-xs font-bold">
            IMAX
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-100 line-clamp-1">
              {movieTitle}
            </p>
            <div className="mt-1 flex items-center gap-2">
              <span className="inline-block h-3 w-20 bg-[repeating-linear-gradient(90deg,#10b981_0px,#10b981_2px,transparent_2px,transparent_5px)] opacity-70" />
              <span className="text-[11px] font-mono text-emerald-400">
                {region} • CINEMA
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setAlertEnabled((prev) => !prev)}
          className={`px-4 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            alertEnabled
              ? "bg-emerald-500 text-slate-950 shadow-[0_0_20px_rgba(16,185,129,0.4)]"
              : "bg-emerald-500/15 text-emerald-300 border border-emerald-400/40 hover:bg-emerald-500/25"
          }`}
        >
          {alertEnabled
            ? "✓ OTT Drop Alert Active"
            : "🔔 Notify on OTT Release"}
        </button>
      </div>
    </section>
  );
}
