"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { NAV_CATEGORIES } from "@/lib/nav-config";
import { getImageUrl } from "@/lib/image";
import type { TmdbMovieSummary } from "@/lib/tmdb";
import { createSlug } from "@/lib/slug";

// CHANGED: module-level cache — the overlay used to refetch trends on every open.
let trendsCache: TmdbMovieSummary[] | null = null;

export function Navbar() {
  const pathname = usePathname();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [liveResults, setLiveResults] = useState<TmdbMovieSummary[]>([]);
  const [trendingMovies, setTrendingMovies] = useState<TmdbMovieSummary[]>(
    trendsCache ?? [],
  );
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!mobileSearchOpen || trendsCache) return;

    let cancelled = false;
    async function loadInitialTrends() {
      try {
        // CHANGED: one request. The trending-tv call was fetched, parsed and never used.
        const res = await fetch("/api/movies?type=trending-movies");
        const data = res.ok
          ? ((await res.json()) as { results?: TmdbMovieSummary[] })
          : { results: [] };
        const results = (data.results || []).slice(0, 10);
        trendsCache = results;
        if (!cancelled) setTrendingMovies(results);
      } catch {
        if (!cancelled) setTrendingMovies([]);
      }
    }

    void loadInitialTrends();
    return () => {
      cancelled = true;
    };
  }, [mobileSearchOpen]);

  useEffect(() => {
    if (!mobileSearchOpen) return;
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setLiveResults([]);
      setSearching(false);
      return;
    }

    // CHANGED: abort the previous request so abandoned keystrokes don't finish a Worker invocation.
    const controller = new AbortController();
    setSearching(true);

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/movies?q=${encodeURIComponent(trimmed)}&page=1`,
          { signal: controller.signal },
        );
        const data = res.ok
          ? ((await res.json()) as { results?: TmdbMovieSummary[] })
          : { results: [] };
        setLiveResults((data.results || []).slice(0, 10));
      } catch (err) {
        if ((err as Error).name !== "AbortError") setLiveResults([]);
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 500);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, mobileSearchOpen]);

  useEffect(() => {
    if (drawerOpen || mobileSearchOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerOpen, mobileSearchOpen]);

  const toggleDrawer = () => {
    setMobileSearchOpen(false);
    setDrawerOpen((prev) => !prev);
  };

  const openMobileSearch = () => {
    setDrawerOpen(false);
    setMobileSearchOpen(true);
  };

  const closeMobileSearch = () => {
    setMobileSearchOpen(false);
    setSearchQuery("");
    setLiveResults([]);
  };

  const toggleAccordion = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#050809]/95 backdrop-blur-xl border-b border-emerald-500/20">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 h-14 lg:h-16 flex items-center justify-between gap-3">
          {/* Left: Hamburger + Brand */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={toggleDrawer}
              aria-expanded={drawerOpen}
              aria-label="Toggle menu"
              className="lg:hidden inline-flex items-center justify-center p-2 text-slate-100 hover:text-emerald-300 active:scale-95 transition touch-manipulation select-none cursor-pointer"
            >
              {drawerOpen ? (
                <svg
                  className="h-6 w-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              ) : (
                <svg
                  className="h-6 w-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                </svg>
              )}
            </button>

            <Link
              prefetch={false}
              href="/"
              onClick={() => {
                setDrawerOpen(false);
                setMobileSearchOpen(false);
              }}
              className="flex items-center gap-2 shrink-0"
            >
              <span className="h-8 w-8 lg:h-9 lg:w-9 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center text-slate-950 font-black text-xs lg:text-sm">
                FV
              </span>
              <div className="flex items-center gap-1.5">
                <span className="text-base lg:text-lg font-extrabold tracking-tight bg-gradient-to-r from-emerald-300 via-teal-200 to-cyan-300 bg-clip-text text-transparent leading-none">
                  FlickVerse
                </span>
                <span className="rounded bg-emerald-500/15 border border-emerald-400/35 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-300 leading-none">
                  IN
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop Search Bar */}
          <form
            action="/search"
            method="GET"
            className="hidden lg:block flex-1 max-w-md"
          >
            <div className="relative">
              <input
                type="search"
                name="q"
                placeholder="Search Bollywood, South, Hindi dubbed, OTT..."
                aria-label="Search movies"
                className="w-full rounded-xl bg-[#091315] border border-emerald-500/25 pl-3.5 pr-10 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-400 transition"
              />
              <button
                type="submit"
                aria-label="Submit search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-emerald-400 hover:text-emerald-300 text-sm cursor-pointer"
              >
                🔍
              </button>
            </div>
          </form>

          {/* Extreme Right: Mobile Search Icon */}
          <button
            type="button"
            onClick={openMobileSearch}
            aria-label="Open search"
            className="lg:hidden inline-flex items-center justify-center p-2 text-slate-100 hover:text-emerald-300 active:scale-95 transition touch-manipulation select-none cursor-pointer"
          >
            {mobileSearchOpen ? (
              <svg
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            ) : (
              <svg
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            )}
          </button>
        </div>

        {/* Desktop Segmented Curved-Tab Navigation Bar */}
        <nav
          aria-label="Primary Categories"
          className="hidden lg:block bg-[#070f11] border-t border-emerald-500/15"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <ul className="grid grid-cols-8 items-stretch">
              {NAV_CATEGORIES.map((cat, idx) => {
                const hasDropdown = Boolean(cat.items && cat.items.length > 0);
                const isActive = cat.href === "/" ? pathname === "/" : false;

                return (
                  <li key={cat.id} className="group relative flex">
                    <Link
                      prefetch={false}
                      href={cat.href}
                      className={`w-full flex items-center justify-center gap-1.5 px-2 py-3.5 text-xs font-bold tracking-wider uppercase transition-all duration-200 border-t border-r border-emerald-500/20 rounded-tr-2xl ${
                        idx === 0 ? "border-l rounded-tl-xl" : "-ml-px"
                      } ${
                        isActive
                          ? "bg-gradient-to-b from-emerald-500/25 to-[#0b181a] text-emerald-300 border-t-emerald-400/60"
                          : "bg-[#0a1416] text-slate-200 hover:bg-gradient-to-b hover:from-emerald-500/20 hover:to-[#0d1c1f] hover:text-emerald-300 hover:border-emerald-400/45"
                      }`}
                    >
                      <span className="text-sm leading-none" aria-hidden="true">
                        {cat.icon}
                      </span>
                      <span className="truncate">{cat.label}</span>
                      {hasDropdown && (
                        <svg
                          className="h-3 w-3 shrink-0 text-emerald-400/80 transition-transform duration-200 group-hover:rotate-180"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={2.5}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M19 9l-7 7-7-7"
                          />
                        </svg>
                      )}
                    </Link>

                    {hasDropdown && cat.items && (
                      <div
                        className={`invisible opacity-0 translate-y-1.5 group-hover:visible group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 ease-out absolute top-full pt-1 z-50 ${
                          idx >= NAV_CATEGORIES.length - 2
                            ? "right-0"
                            : "left-0"
                        } ${cat.columns === 2 ? "w-80" : "w-64"}`}
                      >
                        <div className="rounded-2xl bg-[#081214]/98 backdrop-blur-2xl border border-emerald-500/30 shadow-[0_20px_50px_rgba(0,0,0,0.85)] p-2">
                          <div className="px-3 py-1.5 mb-1 border-b border-emerald-500/15 flex items-center justify-between">
                            <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                              {cat.label}
                            </span>
                            <span className="text-[10px] text-slate-500">
                              India Catalog
                            </span>
                          </div>

                          <ul
                            className={
                              cat.columns === 2
                                ? "grid grid-cols-2 gap-1"
                                : "flex flex-col gap-0.5"
                            }
                          >
                            {cat.items.map((sub) => (
                              <li key={sub.label}>
                                <Link
                                  prefetch={false}
                                  href={sub.href}
                                  className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-200 hover:bg-emerald-500/15 hover:text-emerald-300 transition-colors"
                                >
                                  <span className="truncate">{sub.label}</span>
                                  {sub.badge && (
                                    <span className="shrink-0 rounded bg-emerald-500/20 border border-emerald-400/35 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-300">
                                      {sub.badge}
                                    </span>
                                  )}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>
      </header>

      {/* Mobile Left Slide-In Drawer */}
      <div
        className={`fixed inset-0 z-[60] lg:hidden transition-opacity duration-200 ${
          drawerOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
      >
        <div
          onClick={() => setDrawerOpen(false)}
          className="fixed inset-0 bg-black/75 backdrop-blur-xs"
        />

        <aside
          aria-label="Mobile Menu"
          className={`fixed top-0 left-0 bottom-0 w-80 max-w-[85vw] bg-[#070f11] border-r border-emerald-500/25 flex flex-col transition-transform duration-300 ease-out ${
            drawerOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="h-14 px-4 flex items-center justify-between border-b border-emerald-500/15">
            <span className="text-sm font-extrabold uppercase tracking-wider text-emerald-300">
              FlickVerse Menu
            </span>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close menu"
              className="p-2 text-slate-300 hover:text-emerald-300 touch-manipulation cursor-pointer"
            >
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
            {NAV_CATEGORIES.map((cat) => {
              const hasSubItems = Boolean(cat.items && cat.items.length > 0);
              const isOpen = expandedId === cat.id;

              return (
                <div
                  key={cat.id}
                  className="rounded-none border-t-0 border-x-0 border-b border-emerald-500/20 bg-transparent overflow-hidden"
                >
                  {hasSubItems ? (
                    <>
                      <button
                        type="button"
                        onClick={() => toggleAccordion(cat.id)}
                        aria-expanded={isOpen}
                        className="w-full flex items-center justify-between px-3.5 py-3 text-xs font-bold uppercase tracking-wider text-slate-100 hover:text-emerald-300 touch-manipulation cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5">
                          <span className="text-base">{cat.icon}</span>
                          <span>{cat.label}</span>
                        </span>
                        <svg
                          className={`h-4 w-4 text-emerald-400 transition-transform duration-200 ${
                            isOpen ? "rotate-180" : ""
                          }`}
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={2.5}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M19 9l-7 7-7-7"
                          />
                        </svg>
                      </button>

                      {isOpen && cat.items && (
                        <div className="bg-[#060c0e] border-t border-emerald-500/15 px-2.5 py-2 space-y-1">
                          {cat.items.map((sub) => (
                            <Link
                              prefetch={false}
                              key={sub.label}
                              href={sub.href}
                              onClick={() => setDrawerOpen(false)}
                              className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs text-slate-300 hover:bg-emerald-500/15 hover:text-emerald-300"
                            >
                              <span>{sub.label}</span>
                              {sub.badge && (
                                <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-300">
                                  {sub.badge}
                                </span>
                              )}
                            </Link>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <Link
                      prefetch={false}
                      href={cat.href}
                      onClick={() => setDrawerOpen(false)}
                      className="flex items-center gap-2.5 px-3.5 py-3 text-xs font-bold uppercase tracking-wider text-slate-100 hover:text-emerald-300"
                    >
                      <span className="text-base">{cat.icon}</span>
                      <span>{cat.label}</span>
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        </aside>
      </div>

      {/* Mobile Full-Width & Full-Height Search Overlay */}
      {mobileSearchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Search Movies and Web Series"
          className="fixed inset-0 z-[70] lg:hidden bg-[#050809] flex flex-col w-full h-full overflow-hidden"
        >
          <div className="px-3.5 py-3 border-b border-emerald-500/20 bg-[#070f11] flex items-center gap-2.5">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoFocus
              placeholder="Type movie or web series name..."
              aria-label="Search movie name"
              className="flex-1 rounded-xl bg-[#0b1618] border border-emerald-500/30 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
            />
            <button
              type="button"
              onClick={closeMobileSearch}
              className="px-3 py-2 text-sm font-semibold text-emerald-300 hover:text-white shrink-0 touch-manipulation cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-6">
            {searchQuery.trim() ? (
              <div className="space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  {searching
                    ? "Searching..."
                    : `Results for "${searchQuery.trim()}"`}
                </h2>

                {!searching && liveResults.length === 0 ? (
                  <p className="text-sm text-slate-400 py-6">
                    No matching movies found.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {liveResults.map((movie) => {
                      const poster = getImageUrl(movie.poster_path, "w185");
                      return (
                        <Link
                          prefetch={false}
                          key={movie.id}
                          href={`/movie/${createSlug(movie.title, movie.id)}`}
                          onClick={closeMobileSearch}
                          className="flex items-center gap-3 rounded-xl bg-[#091214] border border-emerald-500/15 p-2 hover:border-emerald-400/40"
                        >
                          <div className="relative h-14 w-10 rounded-lg overflow-hidden bg-[#0e191b] shrink-0">
                            {poster && (
                              <Image
                                src={poster}
                                alt={movie.title}
                                fill
                                sizes="40px"
                                className="object-cover"
                              />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-white truncate">
                              {movie.title}
                            </p>
                            <p className="text-xs text-slate-400">
                              {movie.release_date
                                ? movie.release_date.slice(0, 4)
                                : "TBA"}
                              {movie.vote_average > 0
                                ? ` • ★ ${movie.vote_average.toFixed(1)}`
                                : ""}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <section className="space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  Trending Movies
                </h2>
                <div className="flex flex-wrap gap-2">
                  {trendingMovies.map((movie) => (
                    <Link
                      prefetch={false}
                      key={movie.id}
                      href={`/movie/${createSlug(movie.title, movie.id)}`}
                      onClick={closeMobileSearch}
                      className="rounded-xl bg-[#091214] border border-emerald-500/25 px-3.5 py-2 text-xs font-semibold text-slate-100 hover:border-emerald-400/60 hover:text-emerald-300 transition"
                    >
                      {movie.title}
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      )}
    </>
  );
}
