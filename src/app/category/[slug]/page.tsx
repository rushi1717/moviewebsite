import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  discoverMovies,
  getTrendingIndiaMovies,
  type TmdbMovieSummary,
} from "@/lib/tmdb";
import { CATEGORY_INFO } from "@/lib/editorial";
import { buildPageMetadata } from "@/lib/seo";
import { InfiniteMovieGrid } from "@/components/InfiniteMovieGrid";

export const revalidate = 1800;

const LOADERS: Record<string, () => Promise<TmdbMovieSummary[]>> = {
  bollywood: async () =>
    (
      await discoverMovies({
        originCountry: "IN",
        lang: "hi",
        sortBy: "popularity.desc",
        page: 1,
      })
    ).results,
  "south-indian": async () =>
    (
      await discoverMovies({
        originCountry: "IN",
        lang: "ta|te|ml|kn",
        sortBy: "popularity.desc",
        page: 1,
      })
    ).results,
  hollywood: async () =>
    (await discoverMovies({ lang: "en", sortBy: "popularity.desc", page: 1 }))
      .results,
  ott: () => getTrendingIndiaMovies(1),
  anime: async () =>
    (
      await discoverMovies({
        genre: "16",
        lang: "ja",
        sortBy: "popularity.desc",
        page: 1,
      })
    ).results,
};

// Matches each loader above, expressed as /api/movies parameters so infinite scroll continues the same list.
const FILTERS: Record<string, Record<string, string>> = {
  bollywood: { industry: "bollywood" },
  "south-indian": { industry: "south" },
  hollywood: { industry: "hollywood" },
  ott: {},
  anime: { genre: "16", lang: "ja" },
};

// NEW: only five fixed categories, and only those that actually have a loader.
export async function generateStaticParams() {
  return Object.keys(CATEGORY_INFO)
    .filter((slug) => typeof LOADERS[slug] === "function")
    .map((slug) => ({ slug }));
}

// NEW: an unknown category 404s from the prerender manifest.
export const dynamicParams = false;

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const meta = CATEGORY_INFO[slug];
  if (!meta) return { robots: { index: false } };
  return buildPageMetadata({
    title: `${meta.title} – Popular Right Now`,
    description: `${meta.subtitle}. Updated every 30 minutes with cast, ratings and where to watch in India.`,
    path: `/category/${slug}`,
  });
}

export default async function CategoryPage({ params }: PageProps) {
  const { slug } = await params;
  const meta = CATEGORY_INFO[slug];
  const load = LOADERS[slug];
  if (!meta || !load) notFound();

  const movies = await load();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-emerald-500/20 pb-5">
        <div className="space-y-2">
          <span className="inline-block rounded-full bg-emerald-500/15 border border-emerald-400/35 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
            FlickVerse India
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            {meta.title}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
            {meta.intro}
          </p>
        </div>
        <Link
          prefetch={false}
          href="/search"
          className="self-start sm:self-auto shrink-0 rounded-xl bg-[#0b1618] border border-emerald-500/25 px-4 py-2 text-xs font-bold text-emerald-300 hover:border-emerald-400 transition"
        >
          Search all movies →
        </Link>
      </div>

      <InfiniteMovieGrid
        key={slug}
        initialMovies={movies}
        filterParams={FILTERS[slug] ?? {}}
        priorityCount={6}
      />
    </div>
  );
}
