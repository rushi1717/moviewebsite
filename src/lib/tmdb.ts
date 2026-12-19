import { cache } from "react";
import { notFound } from "next/navigation";

export { getImageUrl, TMDB_IMAGE_BASE } from "./image";

/**
 * Override with TMDB_API_BASE if api.themoviedb.org is blocked on your network
 * (common on some Indian ISPs) and you route through a proxy/mirror you control.
 */
const TMDB_BASE = (
  process.env.TMDB_API_BASE || "https://api.themoviedb.org/3"
).replace(/\/$/, "");

// 8s x 3 attempts held the invocation far too long on a 10ms CPU budget.
// A stale page beats a slow render, so fail fast.
const REQUEST_TIMEOUT_MS = 4000;
const MAX_ATTEMPTS = 2;

export interface TmdbMovieSummary {
  id: number;
  title: string;
  original_title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  vote_average: number;
  vote_count: number;
  popularity: number;
  genre_ids?: number[];
  original_language: string;
}

export interface WatchProviderItem {
  provider_id: number;
  provider_name: string;
  logo_path: string;
  display_priority: number;
}

export interface RegionWatchProviders {
  link?: string;
  flatrate?: WatchProviderItem[];
  free?: WatchProviderItem[];
  ads?: WatchProviderItem[];
  rent?: WatchProviderItem[];
  buy?: WatchProviderItem[];
}

export interface TmdbMovieDetail extends TmdbMovieSummary {
  tagline: string;
  runtime: number;
  status: string;
  budget: number;
  revenue: number;
  imdb_id: string | null;
  genres: { id: number; name: string }[];
  production_companies: {
    id: number;
    name: string;
    logo_path: string | null;
    origin_country: string;
  }[];
  spoken_languages: { english_name: string; iso_639_1: string; name: string }[];
  belongs_to_collection: {
    id: number;
    name: string;
    poster_path: string | null;
    backdrop_path: string | null;
  } | null;
  credits: {
    cast: {
      id: number;
      name: string;
      character: string;
      profile_path: string | null;
      order: number;
    }[];
    crew: {
      id: number;
      name: string;
      job: string;
      department: string;
    }[];
  };
  videos: {
    results: {
      id: string;
      key: string;
      name: string;
      site: string;
      type: string;
      official: boolean;
      published_at: string;
    }[];
  };
  "watch/providers": {
    results: Record<string, RegionWatchProviders>;
  };
  similar: {
    results: TmdbMovieSummary[];
  };
  recommendations: {
    results: TmdbMovieSummary[];
  };
  keywords: {
    keywords: { id: number; name: string }[];
  };
  release_dates: {
    results: {
      iso_3166_1: string;
      release_dates: {
        certification: string;
        type: number;
        release_date: string;
      }[];
    }[];
  };
}

export interface TmdbCollectionDetail {
  id: number;
  name: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  parts: TmdbMovieSummary[];
}

export interface TmdbTvSummary {
  id: number;
  name: string;
  poster_path: string | null;
  first_air_date?: string;
  vote_average?: number;
}

export interface TmdbTvDetail extends TmdbTvSummary {
  overview: string;
  backdrop_path: string | null;
  number_of_seasons?: number;
  number_of_episodes?: number;
  genres?: { id: number; name: string }[];
  networks?: { id: number; name: string }[];
  status?: string;
}

export interface TmdbPersonDetail {
  id: number;
  name: string;
  biography: string;
  profile_path: string | null;
  known_for_department?: string;
  birthday?: string | null;
  place_of_birth?: string | null;
}

export interface TmdbPersonSummary {
  id: number;
  name: string;
  profile_path: string | null;
}

/* ------------------------------------------------------------------ */
/* Core fetch layer: timeout + retry + stale fallback                  */
/* ------------------------------------------------------------------ */

export class TmdbError extends Error {
  status?: number;
  retryable: boolean;
  constructor(message: string, status?: number, retryable = false) {
    super(message);
    this.name = "TmdbError";
    this.status = status;
    this.retryable = retryable;
  }
}

export function isTmdbNotFound(err: unknown): boolean {
  return err instanceof TmdbError && err.status === 404;
}

/** Short, readable description of a failed fetch (Node's "fetch failed" hides the cause). */
export function describeError(err: unknown): string {
  if (err instanceof Error) {
    const cause = (err as Error & { cause?: { code?: string } }).cause;
    return cause?.code ? `${err.message} (${cause.code})` : err.message;
  }
  return String(err);
}

// Last successful response per request. Used only if TMDB is unreachable.
const lastGood = new Map<string, unknown>();
// CHANGED: 30 -> 10. Each entry holds a full payload, often 100-300 KB.
const LAST_GOOD_LIMIT = 10;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function tmdbFetch<T>(
  endpoint: string,
  params: Record<string, string | number> = {},
  revalidate = 3600,
): Promise<T> {
  const url = new URL(`${TMDB_BASE}${endpoint}`);
  Object.entries(params)
    .sort(([a], [b]) => a.localeCompare(b))
    .forEach(([k, v]) => url.searchParams.set(k, String(v)));

  // Cache key never contains credentials.
  const cacheKey = url.toString();

  const headers: Record<string, string> = { Accept: "application/json" };
  if (process.env.TMDB_API_READ_ACCESS_TOKEN) {
    headers.Authorization = `Bearer ${process.env.TMDB_API_READ_ACCESS_TOKEN}`;
  } else if (process.env.TMDB_API_KEY) {
    url.searchParams.set("api_key", process.env.TMDB_API_KEY);
  }

  let lastError: unknown;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    try {
      const res = await fetch(url.toString(), {
        headers,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        next: { revalidate },
        // Cloudflare edge cache (free, no KV/R2): identical TMDB calls are answered from cache.
        // Ignored outside Cloudflare.
        cf: {
          cacheEverything: true,
          cacheTtlByStatus: {
            "200-299": revalidate,
            "404": 3600,
            "500-599": 0,
          },
        },
      } as RequestInit);

      if (res.status === 404)
        throw new TmdbError(`TMDB 404 for ${endpoint}`, 404);
      if (res.status === 429 || res.status >= 500) {
        throw new TmdbError(
          `TMDB ${res.status} for ${endpoint}`,
          res.status,
          true,
        );
      }
      if (!res.ok)
        throw new TmdbError(`TMDB ${res.status} for ${endpoint}`, res.status);

      const data = (await res.json()) as T;
      if (lastGood.size >= LAST_GOOD_LIMIT) {
        const oldest = lastGood.keys().next().value;
        if (oldest !== undefined) lastGood.delete(oldest);
      }
      lastGood.set(cacheKey, data);
      return data;
    } catch (err) {
      lastError = err;
      // Permanent client errors (404, 401, 422...) are not worth retrying.
      if (err instanceof TmdbError && !err.retryable) throw err;
      if (attempt < MAX_ATTEMPTS - 1) await sleep(250 * 2 ** attempt);
    }
  }

  if (lastGood.has(cacheKey)) {
    console.warn(
      `[tmdb] serving stale data for ${endpoint}: ${describeError(lastError)}`,
    );
    return lastGood.get(cacheKey) as T;
  }

  console.error(
    `[tmdb] ${endpoint} failed after ${MAX_ATTEMPTS} attempts: ${describeError(lastError)}`,
  );
  throw lastError instanceof Error
    ? lastError
    : new Error("TMDB request failed");
}

/** Resolve to `fallback` instead of throwing (for non-critical page sections). */
export async function safe<T>(promise: Promise<T>, fallback: T): Promise<T> {
  try {
    return await promise;
  } catch {
    return fallback;
  }
}

/* ------------------------------------------------------------------ */
/* Movie lists                                                         */
/* ------------------------------------------------------------------ */

type ListResponse = {
  results: TmdbMovieSummary[];
  total_results?: number;
  total_pages?: number;
};

export async function getTrendingIndiaMovies(
  page = 1,
): Promise<TmdbMovieSummary[]> {
  const data = await tmdbFetch<ListResponse>(
    "/discover/movie",
    {
      region: "IN",
      watch_region: "IN",
      with_origin_country: "IN",
      sort_by: "popularity.desc",
      "vote_count.gte": 10,
      page,
    },
    1800,
  );
  return data.results;
}

export async function getTrendingMovies(
  timeWindow: "day" | "week" = "week",
  page = 1,
): Promise<TmdbMovieSummary[]> {
  const data = await tmdbFetch<ListResponse>(
    `/trending/movie/${timeWindow}`,
    { page },
    1800,
  );
  return data.results;
}

export async function getNowPlayingMovies(
  region = "IN",
  page = 1,
): Promise<TmdbMovieSummary[]> {
  const data = await tmdbFetch<ListResponse>(
    "/movie/now_playing",
    { region, page },
    3600,
  );
  return data.results;
}

export async function getTopRatedMovies(page = 1): Promise<TmdbMovieSummary[]> {
  const data = await tmdbFetch<ListResponse>(
    "/movie/top_rated",
    { page },
    86400,
  );
  return data.results;
}

export async function getUpcomingMovies(
  region = "IN",
  page = 1,
): Promise<TmdbMovieSummary[]> {
  const data = await tmdbFetch<ListResponse>(
    "/movie/upcoming",
    { region, page },
    3600,
  );
  return data.results;
}

export async function searchMovies(
  query: string,
  page = 1,
): Promise<{ results: TmdbMovieSummary[]; total_results: number }> {
  if (!query.trim()) return { results: [], total_results: 0 };
  const data = await tmdbFetch<ListResponse>(
    "/search/movie",
    { query: query.trim().slice(0, 100), page, include_adult: "false" },
    900,
  );
  return {
    results: data.results,
    total_results: data.total_results ?? data.results.length,
  };
}

export async function discoverMovies(filters: {
  originCountry?: string;
  genre?: string;
  year?: string | number;
  decade?: string;
  lang?: string;
  sortBy?: string;
  page?: number;
  ottProviderId?: string;
}): Promise<{ results: TmdbMovieSummary[]; total_results: number }> {
  const params: Record<string, string | number> = {
    include_adult: "false",
    page: filters.page || 1,
    sort_by: filters.sortBy || "popularity.desc",
  };

  // Rating-sorted lists are dominated by titles with a handful of votes unless filtered.
  if (params.sort_by === "vote_average.desc") params["vote_count.gte"] = 200;

  if (filters.genre) params.with_genres = filters.genre;
  if (filters.year) params.primary_release_year = String(filters.year);
  if (filters.decade) {
    const start = Number(filters.decade);
    params["primary_release_date.gte"] = `${start}-01-01`;
    params["primary_release_date.lte"] = `${start + 9}-12-31`;
  }
  if (filters.lang) params.with_original_language = filters.lang;
  if (filters.originCountry) params.with_origin_country = filters.originCountry;
  if (filters.ottProviderId) {
    params.with_watch_providers = filters.ottProviderId;
    params.watch_region = process.env.DEFAULT_WATCH_REGION || "IN";
  }

  const data = await tmdbFetch<ListResponse>("/discover/movie", params, 1800);
  return {
    results: data.results,
    total_results: data.total_results ?? data.results.length,
  };
}

/* ------------------------------------------------------------------ */
/* Details                                                             */
/* ------------------------------------------------------------------ */

/** React.cache dedupes generateMetadata() + page render into one request. */
export const getMovieFullDetails = cache(
  async (id: number): Promise<TmdbMovieDetail> => {
    return tmdbFetch<TmdbMovieDetail>(
      `/movie/${id}`,
      {
        append_to_response:
          "credits,videos,watch/providers,similar,recommendations,keywords,release_dates",
      },
      3600,
    );
  },
);

/** For pages: 404 -> notFound(), anything else (network) -> rethrow to error.tsx / ISR stale. */
export async function loadMovie(id: number): Promise<TmdbMovieDetail> {
  try {
    return await getMovieFullDetails(id);
  } catch (err) {
    if (isTmdbNotFound(err)) notFound();
    throw err;
  }
}

/** For generateMetadata: never throws. */
export async function getMovieSafe(
  id: number,
): Promise<TmdbMovieDetail | null> {
  try {
    return await getMovieFullDetails(id);
  } catch {
    return null;
  }
}

export const getCollectionDetails = cache(
  async (collectionId: number): Promise<TmdbCollectionDetail> =>
    tmdbFetch<TmdbCollectionDetail>(`/collection/${collectionId}`, {}, 86400),
);

export const getTvDetails = cache(
  async (id: number): Promise<TmdbTvDetail> =>
    tmdbFetch<TmdbTvDetail>(`/tv/${id}`, {}, 3600),
);

export async function getSimilarTv(id: number): Promise<TmdbTvSummary[]> {
  const data = await tmdbFetch<{ results?: TmdbTvSummary[] }>(
    `/tv/${id}/similar`,
    {},
    3600,
  );
  return (data.results || []).slice(0, 10);
}

export async function getTrendingTv(): Promise<TmdbTvSummary[]> {
  const data = await tmdbFetch<{ results?: TmdbTvSummary[] }>(
    "/trending/tv/week",
    {},
    1800,
  );
  return data.results || [];
}

export const getPersonDetails = cache(
  async (id: number): Promise<TmdbPersonDetail> =>
    tmdbFetch<TmdbPersonDetail>(`/person/${id}`, {}, 86400),
);

// Used by person/[slug] generateStaticParams.
export async function getPopularPeople(page = 1): Promise<TmdbPersonSummary[]> {
  const data = await tmdbFetch<{ results?: TmdbPersonSummary[] }>(
    "/person/popular",
    { page },
    86400,
  );
  return data.results ?? [];
}

export async function getPersonMovieCredits(
  id: number,
): Promise<TmdbMovieSummary[]> {
  const data = await tmdbFetch<{
    cast?: TmdbMovieSummary[];
    crew?: TmdbMovieSummary[];
  }>(`/person/${id}/movie_credits`, {}, 86400);

  const seen = new Set<number>();
  return [...(data.cast || []), ...(data.crew || [])]
    .filter((m) => {
      if (!m?.id || seen.has(m.id)) return false;
      seen.add(m.id);
      return true;
    })
    .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
    // CHANGED: 18 -> 12. Six fewer cards and twelve fewer srcset builds per person page.
    .slice(0, 12);
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

export function resolveRegionProviders(
  movie: TmdbMovieDetail,
  preferredRegion = process.env.DEFAULT_WATCH_REGION || "IN",
): { region: string; providers: RegionWatchProviders | null } {
  const results = movie["watch/providers"]?.results || {};
  if (results[preferredRegion]) {
    return { region: preferredRegion, providers: results[preferredRegion] };
  }
  if (results.US) {
    return { region: "US", providers: results.US };
  }
  const fallbackKey = Object.keys(results)[0];
  return {
    region: fallbackKey || preferredRegion,
    providers: fallbackKey ? results[fallbackKey] : null,
  };
}

export function extractCertification(
  movie: TmdbMovieDetail,
  region = "IN",
): string {
  const entries = movie.release_dates?.results || [];
  const target =
    entries.find((r) => r.iso_3166_1 === region) ||
    entries.find((r) => r.iso_3166_1 === "US");
  const cert = target?.release_dates.find((d) =>
    d.certification?.trim(),
  )?.certification;
  // Previously defaulted to "UA", which published a made-up rating. Show nothing instead.
  return cert || "";
}