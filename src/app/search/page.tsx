import type { Metadata } from "next";
import {
  searchMovies,
  discoverMovies,
  getTrendingMovies,
  getNowPlayingMovies,
  getTopRatedMovies,
  getUpcomingMovies,
  getTrendingIndiaMovies,
  type TmdbMovieSummary,
} from "@/lib/tmdb";
import { InfiniteMovieGrid } from "@/components/InfiniteMovieGrid";
import { GENRE_SLUG_BY_ID, GENRES } from "@/lib/editorial";
import { SITE_URL } from "@/lib/site";
import { createDownloadSlug } from "@/lib/slug";
import Link from "next/link";

/**
 * "download abc movie", "abc full movie free download hd" -> "abc".
 * TMDB matches titles only, so intent words must be stripped before searching.
 */
const INTENT_WORDS = /\b(download|downloads|downloading|full|free|hd|movie|movies|film|online|watch|dual audio|hindi dubbed|480p|720p|1080p|4k)\b/gi;
function stripIntent(q: string): { term: string; isDownload: boolean } {
  const isDownload = /\bdownload/i.test(q);
  const term = q.replace(INTENT_WORDS, " ").replace(/\s+/g, " ").trim();
  return { term: term || q, isDownload };
}

type SearchProps = {
  searchParams: Promise<{
    q?: string;
    industry?: string;
    genre?: string;
    year?: string;
    decade?: string;
    lang?: string;
    ott?: string;
    sort?: string;
    category?: string;
  }>;
};

// Same validation as /api/movies: never pass raw query-string values to TMDB.
const RE_GENRE = /^\d{1,6}([,|]\d{1,6}){0,4}$/;
const RE_YEAR = /^(19|20)\d{2}$/;
const RE_DECADE = /^(19|20)\d0$/;
const RE_LANG = /^[a-z]{2,3}(\|[a-z]{2,3}){0,5}$/;
const RE_OTT = /^\d{1,5}$/;

function clean(p: Awaited<SearchProps["searchParams"]>) {
  return {
    q: (p.q || "").trim().slice(0, 100),
    industry: ["bollywood", "south", "hollywood"].includes(p.industry || "") ? (p.industry as string) : "",
    genre: p.genre && RE_GENRE.test(p.genre) ? p.genre : "",
    year: p.year && RE_YEAR.test(p.year) ? p.year : "",
    decade: p.decade && RE_DECADE.test(p.decade) ? p.decade : "",
    lang: p.lang && RE_LANG.test(p.lang) ? p.lang : "",
    ott: p.ott && RE_OTT.test(p.ott) ? p.ott : "",
    sort: p.sort === "rating" ? "rating" : "",
    category: (p.category || "").slice(0, 30),
  };
}

export async function generateMetadata({ searchParams }: SearchProps): Promise<Metadata> {
  const c = clean(await searchParams);
  const hasParams = Object.values(c).some(Boolean);
  const label = c.q ? `Search: ${c.q}` : c.year ? `${c.year} Movies` : "Browse Movies";
  return {
    title: label,
    description: "Search and filter movies by title, genre, year or language on FlickVerse.",
    // Filtered/search URLs are near-infinite combinations; only the bare /search page may be indexed.
    robots: hasParams ? { index: false, follow: true } : { index: true, follow: true },
    alternates: { canonical: `${SITE_URL}/search` },
  };
}

const CATEGORY_HEADINGS: Record<string, string> = {
  "trending-in": "Trending Movies in India",
  trending: "Trending Movies This Week",
  "now-playing": "In Theaters Now",
  "top-rated": "All-Time Top Rated Movies",
  upcoming: "Upcoming Releases",
};

export default async function SearchPage({ searchParams }: SearchProps) {
  const c = clean(await searchParams);

  let movies: TmdbMovieSummary[] = [];
  let heading = "Explore Trending Movies";

  let downloadIntent = false;
  if (c.q) {
    const { term, isDownload } = stripIntent(c.q);
    downloadIntent = isDownload;
    movies = (await searchMovies(term)).results;
    heading = isDownload ? `Download “${term}”: official options` : `Search results for “${c.q}”`;
    c.q = term;
  } else if (c.category === "trending-in") {
    movies = await getTrendingIndiaMovies();
    heading = CATEGORY_HEADINGS["trending-in"];
  } else if (c.category === "trending") {
    movies = await getTrendingMovies("week");
    heading = CATEGORY_HEADINGS.trending;
  } else if (c.category === "now-playing") {
    movies = await getNowPlayingMovies("IN");
    heading = CATEGORY_HEADINGS["now-playing"];
  } else if (c.category === "top-rated") {
    movies = await getTopRatedMovies();
    heading = CATEGORY_HEADINGS["top-rated"];
  } else if (c.category === "upcoming") {
    movies = await getUpcomingMovies("IN");
    heading = CATEGORY_HEADINGS.upcoming;
  } else if (c.genre || c.year || c.decade || c.lang || c.industry || c.ott || c.sort) {
    movies = (
      await discoverMovies({
        genre: c.genre || undefined,
        year: c.year || undefined,
        decade: c.decade || undefined,
        lang: c.lang || undefined,
        originCountry: c.industry === "bollywood" || c.industry === "south" ? "IN" : undefined,
        ottProviderId: c.ott || undefined,
        sortBy: c.sort === "rating" ? "vote_average.desc" : "popularity.desc",
      })
    ).results;
    const genreSlug = c.genre ? GENRE_SLUG_BY_ID[c.genre] : undefined;
    heading =
      [
        c.year && `${c.year} Movies`,
        c.decade && `${c.decade}s Movies`,
        c.lang && `Language: ${c.lang.toUpperCase()}`,
        genreSlug && GENRES[genreSlug].label,
      ]
        .filter(Boolean)
        .join(" • ") || "Filtered Movies";
  } else {
    movies = await getTrendingMovies("week");
  }

  const activeFilters: Record<string, string> = {};
  for (const [k, v] of Object.entries(c)) if (v) activeFilters[k] = v;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <h1 className="text-2xl sm:text-3xl font-extrabold text-white">{heading}</h1>
      {downloadIntent && movies.length > 0 && (
        <div className="rounded-2xl bg-[#091112] border border-emerald-500/25 p-4 space-y-2">
          <p className="text-sm text-slate-300">
            Download pages (official, legal options only) for the best matches:
          </p>
          <ul className="flex flex-wrap gap-2">
            {movies.slice(0, 5).map((m) => (
              <li key={m.id}>
                <Link prefetch={false}
                  href={`/download/${createDownloadSlug(m.title, m.release_date, m.id)}`}
                  className="inline-block rounded-lg bg-emerald-500/15 border border-emerald-400/40 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
                >
                  ⬇ Download {m.title}
                  {m.release_date ? ` (${m.release_date.slice(0, 4)})` : ""}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      <InfiniteMovieGrid initialMovies={movies} filterParams={activeFilters} />
    </div>
  );
}
