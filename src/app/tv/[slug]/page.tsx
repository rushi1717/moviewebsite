import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound, permanentRedirect } from "next/navigation";
import { getTvDetails, getSimilarTv, getTrendingTv, isTmdbNotFound, safe, type TmdbTvSummary } from "@/lib/tmdb";
import { getImageUrl } from "@/lib/image";
import { extractIdFromSlug, createSlug } from "@/lib/slug";
import { SITE_URL } from "@/lib/site";
import { truncate } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";

export const revalidate = 3600;

// NEW: prerender the current trending series so the most-crawled ones cost no render.
// The TV catalogue is unbounded, so this is a bounded seed list, not an exhaustive one.
export async function generateStaticParams() {
  const shows = await safe(getTrendingTv(), [] as TmdbTvSummary[]);
  return shows.slice(0, 60).map((s) => ({ slug: createSlug(s.name, s.id) }));
}

// NEW: explicitly keep on-demand rendering for every series not in the seed list.
export const dynamicParams = true;

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const id = extractIdFromSlug(slug);
  if (!id) return { robots: { index: false } };
  try {
    const show = await getTvDetails(id);
    const year = show.first_air_date ? ` (${show.first_air_date.slice(0, 4)})` : "";
    const title = `${show.name}${year} – Web Series Cast, Rating & Overview`;
    const description = truncate(show.overview || `${show.name}${year}: seasons, rating and similar series.`);
    const url = `${SITE_URL}/tv/${createSlug(show.name, show.id)}`;
    const image = getImageUrl(show.backdrop_path, "w1280") || getImageUrl(show.poster_path, "w780");
    return {
      title,
      description,
      alternates: { canonical: url },
      openGraph: { type: "video.tv_show", title, description, url, images: image ? [{ url: image }] : [] },
      twitter: { card: "summary_large_image", title, description },
    };
  } catch {
    return { title: "TV series" };
  }
}

export default async function TvDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const tvId = extractIdFromSlug(slug);
  if (!tvId) notFound();

  let show;
  try {
    show = await getTvDetails(tvId);
  } catch (err) {
    if (isTmdbNotFound(err)) notFound();
    throw err;
  }

  const canonicalSlug = createSlug(show.name, show.id);
  if (slug !== canonicalSlug) permanentRedirect(`/tv/${canonicalSlug}`);

  const similar = await safe(getSimilarTv(tvId), [] as TmdbTvSummary[]);
  const backdropUrl = getImageUrl(show.backdrop_path, "w1280");
  const posterUrl = getImageUrl(show.poster_path, "w500");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TVSeries",
    name: show.name,
    url: `${SITE_URL}/tv/${canonicalSlug}`,
    description: show.overview || undefined,
    image: posterUrl || undefined,
    startDate: show.first_air_date || undefined,
    numberOfSeasons: show.number_of_seasons,
    numberOfEpisodes: show.number_of_episodes,
    genre: show.genres?.map((g) => g.name),
  };

  return (
    <div className="space-y-10 pb-12">
      <JsonLd data={jsonLd} />

      <section className="relative overflow-hidden border-b border-emerald-500/20 bg-[#071012]">
        {backdropUrl && (
          <div className="relative h-56 sm:h-80 lg:h-96 w-full">
            <Image src={backdropUrl} alt="" aria-hidden="true" fill priority sizes="100vw" className="object-cover object-top opacity-45" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#050809] via-[#050809]/65 to-transparent" />
          </div>
        )}

        <div className="max-w-7xl mx-auto px-4 sm:px-6 -mt-28 sm:-mt-36 relative z-10 pb-8">
          <div className="flex flex-col sm:flex-row gap-5 sm:gap-7 items-start">
            <div className="relative w-32 sm:w-44 aspect-[2/3] rounded-2xl overflow-hidden border border-emerald-500/30 bg-[#0b1618] shrink-0">
              {posterUrl && (
                <Image src={posterUrl} alt={`${show.name} poster`} fill sizes="(max-width: 640px) 128px, 176px" className="object-cover object-top" />
              )}
            </div>

            <div className="space-y-3 flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-cyan-500/15 border border-cyan-400/35 px-3 py-1 font-bold text-cyan-300">
                  Web Series
                </span>
                {(show.vote_average ?? 0) > 0 && (
                  <span className="rounded-full bg-emerald-500/15 border border-emerald-400/35 px-3 py-1 font-bold text-emerald-300">
                    ★ {(show.vote_average ?? 0).toFixed(1)}
                  </span>
                )}
                {show.first_air_date && <span className="text-slate-400">{show.first_air_date.slice(0, 4)}</span>}
                {show.number_of_seasons ? (
                  <span className="text-slate-400">
                    • {show.number_of_seasons} {show.number_of_seasons === 1 ? "Season" : "Seasons"}
                    {show.number_of_episodes ? ` • ${show.number_of_episodes} episodes` : ""}
                  </span>
                ) : null}
              </div>

              <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">{show.name}</h1>

              {show.genres && show.genres.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {show.genres.map((g) => (
                    <span key={g.id} className="rounded-lg bg-[#0b1618] border border-emerald-500/20 px-2.5 py-1 text-[11px] font-semibold text-slate-300">
                      {g.name}
                    </span>
                  ))}
                </div>
              )}

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-3xl">
                {show.overview || "Overview not available yet."}
              </p>

              {show.networks && show.networks.length > 0 && (
                <p className="text-xs text-slate-400">Network: {show.networks.map((n) => n.name).join(", ")}</p>
              )}

              <div className="pt-2 flex flex-wrap gap-3">
                <Link prefetch={false}
                  href="/tv"
                  className="rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-slate-950 hover:opacity-95 transition"
                >
                  More Trending Series
                </Link>
                <Link prefetch={false}
                  href="/"
                  className="rounded-xl bg-[#0b1618] border border-emerald-500/25 px-4 py-2.5 text-xs sm:text-sm font-semibold text-emerald-200 hover:border-emerald-400 transition"
                >
                  Back to Home
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {similar.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-4">
          <h2 className="text-lg sm:text-xl font-bold text-white">Similar Web Series</h2>
          <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-2 sm:grid sm:grid-cols-4 lg:grid-cols-5 sm:overflow-visible">
            {similar.map((item) => {
              const img = getImageUrl(item.poster_path, "w342");
              return (
                <Link prefetch={false}
                  key={item.id}
                  href={`/tv/${createSlug(item.name, item.id)}`}
                  className="w-36 sm:w-auto shrink-0 rounded-xl bg-[#091214] border border-emerald-500/15 overflow-hidden hover:border-emerald-400/40 transition"
                >
                  <div className="relative aspect-[2/3] w-full bg-[#0d181a]">
                    {img && <Image src={img} alt={item.name} fill sizes="(max-width: 640px) 144px, 20vw" loading="lazy" className="object-cover object-top" />}
                  </div>
                  <div className="p-2.5">
                    <p className="text-xs font-semibold text-white truncate">{item.name}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{item.first_air_date ? item.first_air_date.slice(0, 4) : "Series"}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}