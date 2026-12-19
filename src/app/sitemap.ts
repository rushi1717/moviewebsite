import type { MetadataRoute } from "next";
import {
  getTrendingMovies,
  getTopRatedMovies,
  getNowPlayingMovies,
  getUpcomingMovies,
  getTrendingIndiaMovies,
  getTrendingTv,
  safe,
} from "@/lib/tmdb";
import { createSlug, createDownloadSlug } from "@/lib/slug";
import { SITE_URL } from "@/lib/site";
import { GENRES, LANGUAGES, CATEGORY_INFO } from "@/lib/editorial";

// CHANGED: prerendered at build with a daily ISR refresh, instead of six TMDB calls per request.
export const dynamic = "force-static";
export const revalidate = 86400;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const buildTime = new Date();

  // A TMDB outage must not break the sitemap: fall back to static URLs only.
  const [trending, topRated, nowPlaying, upcoming, india, tv] = await Promise.all([
    safe(getTrendingMovies("week"), []),
    safe(getTopRatedMovies(), []),
    safe(getNowPlayingMovies(), []),
    safe(getUpcomingMovies(), []),
    safe(getTrendingIndiaMovies(), []),
    safe(getTrendingTv(), []),
  ]);

  const movies = new Map<number, { title: string; date: string }>();
  [...india, ...trending, ...nowPlaying, ...topRated, ...upcoming].forEach((m) => {
    if (!movies.has(m.id)) movies.set(m.id, { title: m.title, date: m.release_date });
  });

  const entry = (
    path: string,
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"],
    priority: number,
    // CHANGED: real per-URL dates. A single shared timestamp teaches Google to ignore the field.
    lastModified: Date = buildTime,
  ): MetadataRoute.Sitemap[number] => ({
    url: `${SITE_URL}${path}`,
    lastModified,
    changeFrequency,
    priority,
  });

  const staticRoutes: MetadataRoute.Sitemap = [
    entry("/", "daily", 1),
    entry("/tv", "daily", 0.7),
    entry("/download", "daily", 0.8),
    ...Object.keys(LANGUAGES).map((s) => entry(`/download/language/${s}`, "daily", 0.7)),
    ...Object.keys(GENRES).map((s) => entry(`/download/genre/${s}`, "daily", 0.7)),
    entry("/about", "yearly", 0.3),
    entry("/contact", "yearly", 0.3),
    entry("/privacy", "yearly", 0.2),
    entry("/dmca", "yearly", 0.2),
    ...Object.keys(CATEGORY_INFO).map((s) => entry(`/category/${s}`, "daily", 0.8)),
    ...Object.keys(GENRES).map((s) => entry(`/genre/${s}`, "daily", 0.7)),
    ...Object.keys(LANGUAGES).map((s) => entry(`/language/${s}`, "daily", 0.7)),
    entry("/collection/dune-collection-726871", "weekly", 0.6),
  ];

  const thisYear = buildTime.getUTCFullYear();
  const yearRoutes: MetadataRoute.Sitemap = [];
  for (let y = thisYear + 1; y >= thisYear - 15; y--)
    yearRoutes.push(entry(`/year/${y}`, "weekly", 0.5), entry(`/download/year/${y}`, "weekly", 0.6));

  const movieRoutes: MetadataRoute.Sitemap = [];
  movies.forEach(({ title, date }, id) => {
    const slug = createSlug(title, id);
    const released = date ? new Date(`${date}T00:00:00Z`) : buildTime;
    const lastModified = isNaN(released.getTime()) ? buildTime : released;
    movieRoutes.push(
      entry(`/movie/${slug}`, "weekly", 0.8, lastModified),
      entry(`/watch/${slug}`, "weekly", 0.6, lastModified),
      entry(`/download/${createDownloadSlug(title, date, id)}`, "weekly", 0.7, lastModified),
    );
  });

  const tvRoutes: MetadataRoute.Sitemap = tv.map((s) =>
    entry(`/tv/${createSlug(s.name, s.id)}`, "weekly", 0.6),
  );

  return [...staticRoutes, ...yearRoutes, ...movieRoutes, ...tvRoutes];
}