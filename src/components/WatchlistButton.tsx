"use client";

import { useEffect, useState } from "react";
import type { TmdbMovieSummary } from "@/lib/tmdb";

const STORAGE_KEY = "FlickVerse_watchlist_v1";

type Item = Pick<
  TmdbMovieSummary,
  "id" | "title" | "original_title" | "overview" | "poster_path" | "backdrop_path" | "release_date" | "vote_average" | "vote_count" | "popularity" | "original_language"
>;

function read(): Item[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(parsed) ? (parsed as Item[]) : [];
  } catch {
    return [];
  }
}

/** The watchlist page existed but nothing could add to it. This is the missing "add" control. */
export function WatchlistButton({ movie }: { movie: Item }) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSaved(read().some((m) => m.id === movie.id));
  }, [movie.id]);

  const toggle = () => {
    const current = read();
    const exists = current.some((m) => m.id === movie.id);
    // Store only the fields the watchlist grid needs (keeps localStorage small, avoids storing overviews of 50 films).
    const slim: Item = { ...movie, overview: "" };
    const next = exists ? current.filter((m) => m.id !== movie.id) : [slim, ...current].slice(0, 200);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setSaved(!exists);
    } catch {
      /* storage full or blocked */
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      className={`px-5 py-3 rounded-xl border font-semibold text-sm transition cursor-pointer ${
        saved
          ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
          : "bg-[#0b1618] border-slate-600 text-slate-200 hover:border-emerald-400/60"
      }`}
    >
      {saved ? "✓ In Watchlist" : "+ Add to Watchlist"}
    </button>
  );
}
