import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound, permanentRedirect } from "next/navigation";
import {
  loadMovie,
  getMovieSafe,
  resolveRegionProviders,
  extractCertification,
  // NEW: needed for build-time params
  getTrendingIndiaMovies,
  getNowPlayingMovies,
  getTrendingMovies,
  safe,
} from "@/lib/tmdb";
import { getImageUrl } from "@/lib/image";
import { extractIdFromSlug, createSlug, createDownloadSlug } from "@/lib/slug";
import { buildMovieSeoMetadata, buildMovieJsonLd } from "@/lib/seo";
import { buildMovieSummary, buildMovieFaqs } from "@/lib/content";
import { GENRE_SLUG_BY_ID, LANGUAGES } from "@/lib/editorial";
import { StreamingAvailability } from "@/components/StreamingAvailability";
import { MovieCard } from "@/components/MovieCard";
import { TrailerEmbed } from "@/components/TrailerEmbed";
import { WatchlistButton } from "@/components/WatchlistButton";
import { JsonLd } from "@/components/JsonLd";
import { DownloadButton } from "@/components/DownloadButton";
import { AdBanner } from "@/components/ads/AdBanner";

export const revalidate = 86400;
// Unknown slugs still render on demand, then land in the edge cache.
export const dynamicParams = true;

// CHANGED: built once per isolate instead of once per render — Intl construction is expensive on Workers.
const IN_NUMBER = new Intl.NumberFormat("en-IN");

type PageProps = { params: Promise<{ slug: string }> };

// NEW: prerender the popular catalogue at build time so these pages never cost Worker CPU.
// Everything outside this list still works via dynamicParams.
export async function generateStaticParams() {
  const [india, nowPlaying, trending] = await Promise.all([
    safe(getTrendingIndiaMovies(), []),
    safe(getNowPlayingMovies(), []),
    safe(getTrendingMovies("week"), []),
  ]);

  const seen = new Set<number>();
  const params: { slug: string }[] = [];

  for (const movie of [...india, ...nowPlaying, ...trending]) {
    if (!movie?.id || !movie?.title || seen.has(movie.id)) continue;
    seen.add(movie.id);
    params.push({ slug: createSlug(movie.title, movie.id) });
  }

  return params;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const id = extractIdFromSlug(slug);
  if (!id) return { robots: { index: false } };
  const movie = await getMovieSafe(id);
  // TMDB unreachable: don't let a transient outage turn into a noindexed/empty title for crawlers.
  if (!movie) return { title: "Movie details" };
  return buildMovieSeoMetadata(movie, "overview");
}

export default async function MovieDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const id = extractIdFromSlug(slug);
  if (!id) notFound();

  const movie = await loadMovie(id);
  const canonicalSlug = createSlug(movie.title, movie.id);
  // One URL per movie: /movie/anything-27205 permanently redirects to the canonical slug.
  if (slug !== canonicalSlug) permanentRedirect(`/movie/${canonicalSlug}`);

  const year = movie.release_date ? movie.release_date.slice(0, 4) : "";
  const certification = extractCertification(movie);
  const { region, providers } = resolveRegionProviders(movie);

  const posterUrl = getImageUrl(movie.poster_path, "w500");
  const backdropUrl = getImageUrl(movie.backdrop_path, "w780");
  const director = movie.credits?.crew?.find((c) => c.job === "Director");
  const trailer =
    movie.videos?.results?.find(
      (v) => v.site === "YouTube" && v.type === "Trailer" && v.official,
    ) ||
    movie.videos?.results?.find(
      (v) => v.site === "YouTube" && v.type === "Trailer",
    );

  const summary = buildMovieSummary(movie);
  const faqs = buildMovieFaqs(movie);
  const jsonLd = buildMovieJsonLd(movie, "overview", faqs);
  const languageSlug = Object.entries(LANGUAGES).find(
    ([, l]) => l.code === movie.original_language,
  )?.[0];
  // CHANGED: hoisted — this was joined twice, once per ternary branch.
  const spokenLanguages =
    movie.spoken_languages.map((l) => l.english_name).join(", ") ||
    movie.original_language;

  // CHANGED: use TMDB recommendations (genre/keyword driven) instead of `similar`
  // (ID proximity), prefer same-language titles, drop self and posterless entries.
  const recommendations = [
    ...(movie.recommendations?.results ?? []),
    ...(movie.similar?.results ?? []),
  ]
    .filter(
      (rec, i, arr) =>
        rec?.id &&
        rec.id !== movie.id &&
        rec.poster_path &&
        arr.findIndex((r) => r.id === rec.id) === i,
    )
    .sort((a, b) => {
      const aLang = a.original_language === movie.original_language ? 1 : 0;
      const bLang = b.original_language === movie.original_language ? 1 : 0;
      if (aLang !== bLang) return bLang - aLang;
      return (b.vote_count ?? 0) - (a.vote_count ?? 0);
    })
    .slice(0, 6);

  return (
    <article className="pb-12">
      <JsonLd data={jsonLd} />

      <div className="relative border-b border-emerald-500/20">
        {backdropUrl && (
          <Image
            src={backdropUrl}
            alt=""
            aria-hidden="true"
            fill
            sizes="100vw"
            className="object-cover opacity-25"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#050809] via-[#050809]/85 to-[#050809]/60" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-[260px_1fr] gap-8 items-start">
          <div className="relative aspect-[2/3] w-52 md:w-full mx-auto rounded-2xl overflow-hidden border border-emerald-500/30 shadow-2xl bg-[#091112]">
            {posterUrl && (
              <Image
                src={posterUrl}
                alt={`${movie.title}${year ? ` (${year})` : ""} official poster`}
                fill
                priority
                sizes="260px"
                className="object-cover"
              />
            )}
          </div>

          <div className="space-y-5">
            <div>
              <nav
                aria-label="Breadcrumb"
                className="text-xs text-slate-400 mb-2 flex items-center gap-2"
              >
                <Link
                  prefetch={false}
                  href="/"
                  className="hover:text-emerald-300"
                >
                  Home
                </Link>
                <span aria-hidden="true">/</span>
                <span className="text-emerald-300" aria-current="page">
                  {movie.title}
                </span>
              </nav>

              <h1 className="text-3xl sm:text-4xl font-extrabold text-white">
                {movie.title}{" "}
                {year && (
                  <span className="text-slate-400 font-normal">({year})</span>
                )}
              </h1>
              {movie.tagline && (
                <p className="mt-1 text-sm italic text-emerald-300/90">
                  “{movie.tagline}”
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              {movie.vote_count > 0 && (
                <span className="rounded-lg bg-emerald-500/15 border border-emerald-400/40 px-2.5 py-1 font-bold text-emerald-300">
                  ★ {movie.vote_average.toFixed(1)} (
                  {IN_NUMBER.format(movie.vote_count)} votes)
                </span>
              )}
              {certification && (
                <span className="rounded-lg bg-[#0d181a] border border-slate-700 px-2.5 py-1 text-slate-200">
                  {certification}
                </span>
              )}
              {movie.runtime > 0 && (
                <span className="rounded-lg bg-[#0d181a] border border-slate-700 px-2.5 py-1 text-slate-200">
                  {Math.floor(movie.runtime / 60)}h {movie.runtime % 60}m
                </span>
              )}
              {movie.genres.map((g) => {
                const gs = GENRE_SLUG_BY_ID[String(g.id)];
                const cls =
                  "rounded-lg bg-cyan-950/50 border border-cyan-500/25 px-2.5 py-1 text-cyan-200";
                return gs ? (
                  <Link
                    prefetch={false}
                    key={g.id}
                    href={`/genre/${gs}`}
                    className={`${cls} hover:border-cyan-400`}
                  >
                    {g.name}
                  </Link>
                ) : (
                  <span key={g.id} className={cls}>
                    {g.name}
                  </span>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                prefetch={false}
                href={`/watch/${canonicalSlug}`}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-bold text-sm shadow-[0_0_25px_rgba(16,185,129,0.3)] hover:opacity-95 transition"
              >
                ▶ Where to Watch
              </Link>
              <DownloadButton
                slug={createDownloadSlug(
                  movie.title,
                  movie.release_date,
                  movie.id,
                )}
                title={movie.title}
              />
              <WatchlistButton
                movie={{
                  id: movie.id,
                  title: movie.title,
                  original_title: movie.original_title,
                  overview: "",
                  poster_path: movie.poster_path,
                  backdrop_path: movie.backdrop_path,
                  release_date: movie.release_date,
                  vote_average: movie.vote_average,
                  vote_count: movie.vote_count,
                  popularity: movie.popularity,
                  original_language: movie.original_language,
                }}
              />
              {movie.belongs_to_collection && (
                <Link
                  prefetch={false}
                  href={`/collection/${createSlug(movie.belongs_to_collection.name, movie.belongs_to_collection.id)}`}
                  className="px-5 py-3 rounded-xl bg-[#0b1618] border border-cyan-400/35 text-cyan-200 font-semibold text-sm hover:bg-cyan-500/10 transition"
                >
                  📚 {movie.belongs_to_collection.name}
                </Link>
              )}
            </div>

            {movie.overview && (
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Synopsis
                </h2>
                <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                  {movie.overview}
                </p>
              </div>
            )}

            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-emerald-500/15 text-xs">
              <div>
                <dt className="text-slate-400">Director</dt>
                <dd className="font-semibold text-slate-100 mt-0.5">
                  {director?.id && director?.name ? (
                    <Link
                      prefetch={false}
                      href={`/person/${createSlug(director.name, director.id)}`}
                      className="text-emerald-300 hover:underline"
                    >
                      {director.name}
                    </Link>
                  ) : (
                    director?.name || "—"
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Release Date</dt>
                <dd className="font-semibold text-slate-100 mt-0.5">
                  {movie.release_date || "TBA"}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Languages</dt>
                <dd className="font-semibold text-slate-100 mt-0.5">
                  {languageSlug ? (
                    <Link
                      prefetch={false}
                      href={`/language/${languageSlug}`}
                      className="text-emerald-300 hover:underline"
                    >
                      {spokenLanguages}
                    </Link>
                  ) : (
                    spokenLanguages
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Status</dt>
                <dd className="font-semibold text-emerald-300 mt-0.5">
                  {movie.status}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-8 space-y-10">
        <section
          aria-labelledby="about-heading"
          className="max-w-3xl space-y-3"
        >
          <h2 id="about-heading" className="text-xl font-bold text-white">
            About {movie.title}
          </h2>
          {summary.map((p, i) => (
            <p
              key={i}
              className="text-sm sm:text-base text-slate-300 leading-relaxed"
            >
              {p}
            </p>
          ))}
          <p className="text-xs text-slate-500">
            Facts and ratings come from TMDB and are refreshed regularly.
            Availability can change at any time.
          </p>
        </section>

        <StreamingAvailability
          movieTitle={movie.title}
          releaseDate={movie.release_date}
          status={movie.status}
          region={region}
          providers={providers}
        />

        {trailer && (
          <section aria-labelledby="trailer-heading">
            <h2
              id="trailer-heading"
              className="text-xl font-bold text-white mb-4"
            >
              Official Trailer
            </h2>
            <TrailerEmbed videoId={trailer.key} title={trailer.name} />
          </section>
        )}

        {movie.credits?.cast?.length > 0 && (
          <section aria-labelledby="cast-heading">
            <h2 id="cast-heading" className="text-xl font-bold text-white mb-4">
              Top Cast
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4">
              {movie.credits.cast.slice(0, 10).map((actor) => {
                const profile = getImageUrl(actor.profile_path, "w185");
                return (
                  <Link
                    prefetch={false}
                    key={actor.id}
                    href={`/person/${createSlug(actor.name, actor.id)}`}
                    className="rounded-xl bg-[#091112] border border-emerald-500/15 hover:border-emerald-400/40 p-3 text-center transition"
                  >
                    <div className="relative h-20 w-20 mx-auto rounded-full overflow-hidden bg-[#0e191b] mb-2.5 border border-emerald-500/20">
                      {profile ? (
                        <Image
                          src={profile}
                          alt={actor.name}
                          fill
                          sizes="80px"
                          loading="lazy"
                          className="object-cover"
                        />
                      ) : (
                        <div className="h-full flex items-center justify-center text-xs text-slate-500">
                          {actor.name.slice(0, 2)}
                        </div>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-slate-100 line-clamp-1">
                      {actor.name}
                    </p>
                    <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                      {actor.character}
                    </p>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        <AdBanner />
        {faqs.length > 0 && (
          <section aria-labelledby="faq-heading" className="max-w-3xl">
            <h2 id="faq-heading" className="text-xl font-bold text-white mb-4">
              {movie.title}: frequently asked questions
            </h2>
            <div className="space-y-3">
              {faqs.map((f) => (
                <details
                  key={f.q}
                  className="group rounded-xl bg-[#091112] border border-emerald-500/15 p-4 open:border-emerald-400/40"
                >
                  <summary className="cursor-pointer list-none text-sm font-semibold text-slate-100 flex items-center justify-between gap-3">
                    {f.q}
                    <span
                      className="text-emerald-400 transition-transform group-open:rotate-45"
                      aria-hidden="true"
                    >
                      +
                    </span>
                  </summary>
                  <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">
                    {f.a}
                  </p>
                </details>
              ))}
            </div>
          </section>
        )}

        {recommendations.length > 0 && (
          <section aria-labelledby="rec-heading">
            <h2 id="rec-heading" className="text-xl font-bold text-white mb-4">
              Recommended Movies
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
              {recommendations.map((rec) => (
                <MovieCard key={rec.id} movie={rec} />
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
