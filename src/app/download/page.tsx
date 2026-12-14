import type { Metadata } from "next";
import Link from "next/link";
import {
  getTrendingIndiaMovies,
  getTrendingMovies,
  getNowPlayingMovies,
  getTopRatedMovies,
  safe,
  type TmdbMovieSummary,
} from "@/lib/tmdb";
import { createDownloadSlug } from "@/lib/slug";
import { GENRES, LANGUAGES } from "@/lib/editorial";
import { buildPageMetadata } from "@/lib/seo";
import { MovieCard } from "@/components/MovieCard";
import { JsonLd } from "@/components/JsonLd";
import { SITE_URL } from "@/lib/site";

export const revalidate = 1800;

export const metadata: Metadata = buildPageMetadata({
  title: "Download Movies – Official HD Download Options (Bollywood, South, Hollywood)",
  description:
    "Find where to download the latest Bollywood, South Indian and Hollywood movies legally: OTT offline downloads, digital rent and buy options in India.",
  path: "/download",
});

function Section({ title, movies }: { title: string; movies: TmdbMovieSummary[] }) {
  if (!movies.length) return null;
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-bold text-white">{title}</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
        {movies.slice(0, 12).map((m) => (
          <MovieCard key={m.id} movie={m} href={`/download/${createDownloadSlug(m.title, m.release_date, m.id)}`} />
        ))}
      </div>
    </section>
  );
}

export default async function DownloadHubPage() {
  const [india, trending, nowPlaying, topRated] = await Promise.all([
    safe(getTrendingIndiaMovies(), []),
    safe(getTrendingMovies("week"), []),
    safe(getNowPlayingMovies(), []),
    safe(getTopRatedMovies(), []),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: "Download Movies",
        url: `${SITE_URL}/download`,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Download", item: `${SITE_URL}/download` },
        ],
      },
    ],
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <JsonLd data={jsonLd} />
      <header className="space-y-3 max-w-3xl">
        <h1 className="text-2xl sm:text-4xl font-extrabold text-white">Download Movies – Official Options</h1>
        <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
          Looking to download a movie? Pick a title and we show where it can be downloaded legally:
          subscription apps with offline downloads, plus digital stores to rent or buy. FlickVerse does not host
          video files and does not link to pirated copies.{" "}
          <Link prefetch={false} href="/search" className="text-emerald-300 hover:underline">Search for any movie</Link>.
        </p>
      </header>

      <nav aria-label="Download by language, genre and year" className="space-y-4">
        <h2 className="text-xl font-bold text-white">Browse downloads by language, genre and year</h2>
        <ul className="flex flex-wrap gap-2">
          {Object.entries(LANGUAGES).map(([s, l]) => (
            <li key={s}><Link prefetch={false} href={`/download/language/${s}`} className="inline-block rounded-lg bg-[#0b1618] border border-cyan-500/25 px-3 py-1.5 text-xs text-slate-200 hover:border-cyan-400">Download {l.label}</Link></li>
          ))}
          {Object.entries(GENRES).map(([s, g]) => (
            <li key={s}><Link prefetch={false} href={`/download/genre/${s}`} className="inline-block rounded-lg bg-[#0b1618] border border-emerald-500/25 px-3 py-1.5 text-xs text-slate-200 hover:border-emerald-400">Download {g.label}</Link></li>
          ))}
          {Array.from({ length: 8 }, (_, i) => new Date().getUTCFullYear() + 1 - i).map((y) => (
            <li key={y}><Link prefetch={false} href={`/download/year/${y}`} className="inline-block rounded-lg bg-[#0b1618] border border-slate-600 px-3 py-1.5 text-xs text-slate-200 hover:border-slate-400">Download {y} Movies</Link></li>
          ))}
        </ul>
      </nav>

      <Section title="Trending in India" movies={india} />
      <Section title="Trending This Week" movies={trending} />
      <Section title="In Theaters Now" movies={nowPlaying} />
      <Section title="All-Time Top Rated" movies={topRated} />
    </div>
  );
}
