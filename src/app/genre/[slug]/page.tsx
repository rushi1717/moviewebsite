import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { discoverMovies, safe, type TmdbMovieSummary } from "@/lib/tmdb";
import { GENRES } from "@/lib/editorial";
import { buildPageMetadata } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import { InfiniteMovieGrid } from "@/components/InfiniteMovieGrid";
import { JsonLd } from "@/components/JsonLd";
import { createSlug } from "@/lib/slug";

export const revalidate = 1800;

// NEW: the genre key set is fixed and lives in code, so every page is prerendered at build.
export async function generateStaticParams() {
  return Object.keys(GENRES).map((slug) => ({ slug }));
}

// NEW: an unknown genre is a 404 straight from the prerender manifest, no render.
export const dynamicParams = false;

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const genre = GENRES[slug.toLowerCase()];
  if (!genre) return { robots: { index: false } };
  return buildPageMetadata({
    title: `Best ${genre.label} to Watch Now – Ratings & Streaming`,
    description: `${genre.description} Browse the most popular ${genre.label.toLowerCase()} right now with cast, ratings and where to watch in India.`,
    path: `/genre/${slug.toLowerCase()}`,
  });
}

export default async function GenrePage({ params }: PageProps) {
  const { slug } = await params;
  const key = slug.toLowerCase();
  const genre = GENRES[key];
  if (!genre) notFound();

  // Failing here (instead of returning an empty list) keeps the last good cached page alive.
  const { results } = await discoverMovies({ genre: genre.id, sortBy: "popularity.desc", page: 1 });
  const movies: TmdbMovieSummary[] = results;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: genre.label,
    description: genre.description,
    url: `${SITE_URL}/genre/${key}`,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: movies.slice(0, 20).map((m, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: `${SITE_URL}/movie/${createSlug(m.title, m.id)}`,
        name: m.title,
      })),
    },
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <JsonLd data={jsonLd} />
      <div className="border-b border-emerald-500/20 pb-5 space-y-2">
        <span className="inline-block rounded-full bg-emerald-500/15 border border-emerald-400/35 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
          Genre
        </span>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">{genre.label}</h1>
        <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">{genre.intro}</p>
        <p className="text-[11px] text-slate-500">Ranked by current popularity on TMDB, refreshed every 30 minutes.</p>
      </div>

      <InfiniteMovieGrid key={key} initialMovies={movies} filterParams={{ genre: genre.id }} priorityCount={6} />

      <nav aria-label="Other genres" className="pt-4 border-t border-emerald-500/15">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-3">More genres</h2>
        <ul className="flex flex-wrap gap-2">
          {Object.entries(GENRES)
            .filter(([s]) => s !== key)
            .map(([s, g]) => (
              <li key={s}>
                <Link prefetch={false} href={`/genre/${s}`} className="inline-block rounded-lg bg-[#0b1618] border border-emerald-500/20 px-3 py-1.5 text-xs text-slate-300 hover:border-emerald-400 hover:text-emerald-300 transition">
                  {g.label.replace(" Movies", "")}
                </Link>
              </li>
            ))}
        </ul>
      </nav>
    </div>
  );
}