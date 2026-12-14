"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import type { TmdbMovieSummary } from "@/lib/tmdb";
import { getImageUrl } from "@/lib/image";
import { createSlug } from "@/lib/slug";

const STORAGE_KEY = "FlickVerse_watchlist_v1";

export default function WatchlistPage() {
  const [items, setItems] = useState<TmdbMovieSummary[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as TmdbMovieSummary[];
      if (Array.isArray(parsed)) setItems(parsed);
    } catch {
      setItems([]);
    }
  }, []);

  const removeItem = (id: number) => {
    const next = items.filter((m) => m.id !== id);
    setItems(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const clearAll = () => {
    setItems([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage quota errors
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center justify-between gap-4 border-b border-emerald-500/20 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            My Watchlist
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Saved locally on this device ({items.length} {items.length === 1 ? "title" : "titles"})
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="rounded-xl bg-[#0b1618] border border-red-500/30 px-3.5 py-2 text-xs font-bold text-red-300 hover:bg-red-500/10 transition cursor-pointer"
          >
            Clear All
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl bg-[#091214] border border-emerald-500/15 p-8 text-center space-y-3">
          <p className="text-sm sm:text-base font-semibold text-white">
            Your watchlist is empty
          </p>
          <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
            Browse trending Indian movies, theatrical releases, or search titles to build your queue.
          </p>
          <div className="pt-2">
            <Link prefetch={false}
              href="/"
              className="inline-block rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-5 py-2.5 text-xs sm:text-sm font-extrabold text-slate-950"
            >
              Discover Movies
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4">
          {items.map((movie) => {
            const poster = getImageUrl(movie.poster_path, "w500");
            return (
              <div
                key={movie.id}
                className="rounded-xl bg-[#091214] border border-emerald-500/15 overflow-hidden flex flex-col justify-between"
              >
                <Link prefetch={false} href={`/movie/${createSlug(movie.title, movie.id)}`} className="block">
                  <div className="relative aspect-[2/3] w-full bg-[#0d181a]">
                    {poster && (
                      <Image
                        src={poster}
                        alt={movie.title}
                        fill
                        sizes="(max-width: 640px) 50vw, 20vw"
                        className="object-cover object-top"
                      />
                    )}
                  </div>
                  <div className="p-2.5">
                    <p className="text-xs sm:text-sm font-bold text-white truncate">
                      {movie.title}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {movie.release_date ? movie.release_date.slice(0, 4) : "TBA"}
                      {movie.vote_average > 0 ? ` • ★ ${movie.vote_average.toFixed(1)}` : ""}
                    </p>
                  </div>
                </Link>

                <button
                  type="button"
                  onClick={() => removeItem(movie.id)}
                  className="w-full py-2 text-[11px] font-bold uppercase tracking-wider text-slate-300 hover:text-red-300 bg-[#070f11] border-t border-emerald-500/10 transition cursor-pointer"
                >
                  Remove
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}