import Link from "next/link";
import type { Metadata } from "next";
import { AdBanner } from "@/components/ads/AdBanner";
import {
  getTrendingMovies,
  getNowPlayingMovies,
  getTrendingIndiaMovies,
  safe,
  type TmdbMovieSummary,
} from "@/lib/tmdb";
import { getImageUrl } from "@/lib/image";
import { createSlug } from "@/lib/slug";
import { MovieCard } from "@/components/MovieCard";
import { JsonLd } from "@/components/JsonLd";
import { SITE_URL, SITE_NAME } from "@/lib/site";
import { GENRES, LANGUAGES } from "@/lib/editorial";
import { DownloadButton } from "@/components/DownloadButton";

// Rebuilt in the background at most every 30 minutes; visitors always get a cached page.
export const revalidate = 1800;

export const metadata: Metadata = {
  title: { absolute: `${SITE_NAME} – Movie Cast, Ratings, Trailers & Where to Watch in India` },
  alternates: { canonical: SITE_URL },
};

function Row({
  title,
  href,
  movies,
  cta = "View All →",
  grid = false,
}: {
  title: string;
  href: string;
  movies: TmdbMovieSummary[];
  cta?: string;
  grid?: boolean;
}) {
  if (movies.length === 0) return null;
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6" aria-label={title}>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-white">
          <Link prefetch={false} href={href} className="hover:text-emerald-300 transition-colors">
            {title}
          </Link>
        </h2>
        <Link prefetch={false} href={href} aria-hidden="true" tabIndex={-1} className="text-xs font-semibold text-emerald-400 hover:underline">
          {cta}
        </Link>
      </div>
      <div
        className={
          grid
            ? "flex gap-4 overflow-x-auto no-scrollbar pb-2 md:grid md:grid-cols-5 lg:grid-cols-6 md:overflow-visible md:pb-0"
            : "flex gap-4 overflow-x-auto no-scrollbar pb-2"
        }
      >
        {movies.slice(0, 12).map((movie) => (
          <div key={movie.id} className={grid ? "w-40 sm:w-48 shrink-0 md:w-auto" : "w-40 sm:w-48 shrink-0"}>
            <MovieCard movie={movie} />
          </div>
        ))}
      </div>
    </section>
  );
}

export default async function HomePage() {
  const [trendingIndia, trending, nowPlaying] = await Promise.all([
    safe(getTrendingIndiaMovies(), [] as TmdbMovieSummary[]),
    safe(getTrendingMovies("week"), [] as TmdbMovieSummary[]),
    safe(getNowPlayingMovies("IN"), [] as TmdbMovieSummary[]),
  ]);

  // If everything failed, throw so (a) error.tsx renders and (b) Next keeps serving the last good
  // cached page instead of caching an empty homepage for 30 minutes.
  if (![trendingIndia, trending, nowPlaying].some((l) => l.length > 0)) {
    throw new Error("Movie data unavailable (all TMDB requests failed)");
  }

  const spotlight = trendingIndia[0] || trending[0];
  const spotlightSlug = spotlight ? createSlug(spotlight.title, spotlight.id) : "";
  const heroDesktop = spotlight ? getImageUrl(spotlight.backdrop_path, "w1280") : null;
  const heroMobile = spotlight
    ? getImageUrl(spotlight.poster_path, "w780") || getImageUrl(spotlight.backdrop_path, "w780")
    : null;

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: "en-IN",
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_URL}/search?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <div className="space-y-12">
      <JsonLd data={websiteJsonLd} />

      {spotlight && (
        <section
          aria-label="Featured movie"
          className="relative h-[520px] sm:h-[560px] lg:h-[640px] w-full flex items-end overflow-hidden border-b border-emerald-500/20 bg-[#071012]"
        >
          {/*
            One <picture> = one image request, with art direction (portrait poster on phones, widescreen
            backdrop from 640px). The old version rendered two <Image priority> elements, so phones
            downloaded both, and the mobile one used TMDB's multi-megabyte "original" size. Plain <img> also
            avoids the client-side fade-in that kept the LCP image invisible until hydration.
          */}
          {(heroMobile || heroDesktop) && (
            <picture>
              {heroDesktop && <source media="(min-width: 640px)" srcSet={heroDesktop} />}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={(heroMobile || heroDesktop) as string}
                alt={`${spotlight.title} poster`}
                fetchPriority="high"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover object-top"
              />
            </picture>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-[#050809] via-[#050809]/65 to-transparent sm:via-[#050809]/60" />
          <div className="hidden sm:block absolute inset-0 bg-gradient-to-r from-[#050809]/90 via-[#050809]/40 to-transparent" />

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pb-8 sm:pb-12 pt-24 w-full">
            <span className="inline-block rounded-full bg-emerald-500/15 border border-emerald-400/35 px-3 py-1 text-xs font-semibold text-emerald-300 mb-3">
              #1 Trending in India
              {spotlight.vote_average > 0 ? ` • ★ ${spotlight.vote_average.toFixed(1)}` : " • Upcoming"}
            </span>
            <p className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-white max-w-3xl leading-[1.08] tracking-tight">
              {spotlight.title}
            </p>
            <p className="mt-3 text-sm sm:text-base text-slate-300 max-w-2xl line-clamp-2 sm:line-clamp-3">
              {spotlight.overview}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link prefetch={false}
                href={`/watch/${spotlightSlug}`}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-bold text-sm hover:opacity-95 transition"
              >
                Where to Watch
              </Link>
              <DownloadButton slug={spotlightSlug} title={spotlight.title} variant="secondary" />
              <Link prefetch={false}
                href={`/movie/${spotlightSlug}`}
                className="px-5 py-2.5 rounded-xl bg-[#0b1618]/90 border border-slate-700 text-slate-200 font-semibold text-sm hover:border-cyan-400/40 transition"
              >
                Movie Details &amp; Cast
              </Link>
            </div>
          </div>
        </section>
      )}

      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-3">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Find what to watch in India: movies, cast, ratings and streaming
        </h1>
        <p className="text-sm sm:text-base text-slate-300 max-w-3xl leading-relaxed">
          {SITE_NAME} tracks the Bollywood, South Indian and Hollywood films people are watching right now.
          Every title page shows the cast and director, audience rating, trailer and which streaming
          services, rental stores and theatres carry it in India. We don’t host any video; we point you to
          the official platforms.
        </p>
      </section>
      <AdBanner />

      <Row title="Trending in India" href="/category/ott" movies={trendingIndia.slice(1)} cta="Explore All →" />
      <Row title="Trending Movies This Week" href="/search?category=trending" movies={trending} cta="Explore All →" />
      <Row title="In Theaters Now" href="/search?category=now-playing" movies={nowPlaying} grid />

      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-4" aria-label="Browse by genre and language">
        <h2 className="text-xl font-bold text-white">Browse by genre</h2>
        <ul className="flex flex-wrap gap-2.5">
          {Object.entries(GENRES).map(([slug, g]) => (
            <li key={slug}>
              <Link prefetch={false}
                href={`/genre/${slug}`}
                className="inline-block rounded-xl bg-[#0b1618] border border-emerald-500/25 px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:border-emerald-400 transition"
              >
                {g.label.replace(" Movies", "")}
              </Link>
            </li>
          ))}
        </ul>
        <h2 className="text-xl font-bold text-white pt-2">Browse by language</h2>
        <ul className="flex flex-wrap gap-2.5">
          {Object.entries(LANGUAGES).map(([slug, l]) => (
            <li key={slug}>
              <Link prefetch={false}
                href={`/language/${slug}`}
                className="inline-block rounded-xl bg-[#0b1618] border border-cyan-500/25 px-3.5 py-2 text-xs font-semibold text-cyan-200 hover:border-cyan-400 transition"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}