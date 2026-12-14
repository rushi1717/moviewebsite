import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { loadMovie, getMovieSafe, resolveRegionProviders } from "@/lib/tmdb";
import { extractIdFromSlug, createSlug, createDownloadSlug } from "@/lib/slug";
import { buildMovieSeoMetadata, buildMovieJsonLd } from "@/lib/seo";
import { getMovieFacts } from "@/lib/content";
import { StreamingAvailability } from "@/components/StreamingAvailability";
import { JsonLd } from "@/components/JsonLd";

export const revalidate = 86400;

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const id = extractIdFromSlug(slug);
  if (!id) return { robots: { index: false } };
  const movie = await getMovieSafe(id);
  if (!movie) return { title: "Where to watch" };
  return buildMovieSeoMetadata(movie, "watch");
}

export default async function WatchMoviePage({ params }: PageProps) {
  const { slug } = await params;
  const id = extractIdFromSlug(slug);
  if (!id) notFound();

  const movie = await loadMovie(id);
  const canonicalSlug = createSlug(movie.title, movie.id);
  if (slug !== canonicalSlug) permanentRedirect(`/watch/${canonicalSlug}`);

  const year = movie.release_date ? movie.release_date.slice(0, 4) : "";
  const { region, providers } = resolveRegionProviders(movie);
  const facts = getMovieFacts(movie);
  const jsonLd = buildMovieJsonLd(movie, "watch");
  const freeProviders = [...(providers?.free || []), ...(providers?.ads || [])];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <JsonLd data={jsonLd} />

      <nav aria-label="Breadcrumb" className="text-xs text-slate-400 flex items-center gap-2">
        <Link prefetch={false} href="/" className="hover:text-emerald-300">Home</Link>
        <span aria-hidden="true">/</span>
        <Link prefetch={false} href={`/movie/${canonicalSlug}`} className="hover:text-emerald-300">{movie.title}</Link>
        <span aria-hidden="true">/</span>
        <span className="text-emerald-300" aria-current="page">Where to Watch</span>
      </nav>

      <header className="space-y-3">
        <h1 className="text-2xl sm:text-4xl font-extrabold text-white">
          Where to watch {movie.title}
          {year && ` (${year})`} online
        </h1>
        <p className="text-sm sm:text-base text-slate-300">
          Subscription, free ad-supported, rental and purchase options for{" "}
          <strong className="text-emerald-300">{movie.title}</strong> in {region}, based on TMDB and JustWatch data.
        </p>
      </header>

      <section aria-labelledby="summary-heading" className="rounded-2xl bg-[#091112] border border-emerald-500/20 p-6 space-y-3">
        <h2 id="summary-heading" className="text-lg font-bold text-white">
          Streaming summary for {movie.title}
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          {facts.streaming.length > 0
            ? `${movie.title} is currently included with ${facts.streaming.join(", ")} in ${region}.`
            : facts.rentBuy.length > 0
              ? `${movie.title} is not on a subscription service in ${region} right now, but it can be rented or bought from ${facts.rentBuy.slice(0, 5).join(", ")}.`
              : movie.status === "Released"
                ? `We couldn’t find ${movie.title} on any streaming, rental or purchase service in ${region} at the moment.`
                : `${movie.title} has not reached streaming yet (status: ${movie.status}${movie.release_date ? `, release date ${movie.release_date}` : ""}).`}
          {freeProviders.length > 0 && ` Free with ads on ${freeProviders.map((p) => p.provider_name).join(", ")}.`}
        </p>
        <p className="text-xs text-slate-500">
          Provider data is supplied by JustWatch through TMDB and may lag behind real catalogue changes. Always confirm on the platform before subscribing.
        </p>
      </section>

      <StreamingAvailability
        movieTitle={movie.title}
        releaseDate={movie.release_date}
        status={movie.status}
        region={region}
        providers={providers}
      />

      <div className="flex flex-wrap gap-3">
        <Link prefetch={false}
          href={`/movie/${canonicalSlug}`}
          className="px-5 py-2.5 rounded-xl bg-[#0b1618] border border-emerald-400/35 text-emerald-200 text-sm font-semibold"
        >
          ← Cast, Trailer &amp; Details
        </Link>
        <Link prefetch={false}
          href={`/download/${createDownloadSlug(movie.title, movie.release_date, movie.id)}`}
          className="px-5 py-2.5 rounded-xl bg-[#0b1618] border border-slate-700 text-slate-200 text-sm font-semibold"
        >
          ⬇ Download &amp; 4K Specs →
        </Link>
      </div>
    </div>
  );
}
