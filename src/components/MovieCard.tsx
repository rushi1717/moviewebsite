import Link from "next/link";
import Image from "next/image";
import type { TmdbMovieSummary } from "@/lib/tmdb";
import { getImageUrl } from "@/lib/image";
import { createSlug } from "@/lib/slug";

/**
 * Server component on purpose: with ~60 cards per page, making each one a client component
 * (as the old SmartImage-based card did) adds hydration cost and hides the poster
 * (opacity-0) until JavaScript has run.
 */
export function MovieCard({
  movie,
  priority = false,
  href,
}: {
  movie: TmdbMovieSummary;
  priority?: boolean;
  /** Override the link target (e.g. `/download/<slug>`). Defaults to the movie page. */
  href?: string;
}) {
  // CHANGED: only build a slug when the caller didn't supply a target — the download
  // pages pass createDownloadSlug() and this used to compute an unused slug for all 60 cards.
  const target = href || `/movie/${createSlug(movie.title, movie.id)}`;
  const poster = getImageUrl(movie.poster_path, "w342");
  const year = movie.release_date ? movie.release_date.slice(0, 4) : "TBA";
  const rating = movie.vote_average > 0 ? movie.vote_average.toFixed(1) : null;

  return (
    <Link
      prefetch={false}
      href={target}
      className="group relative flex flex-col rounded-xl bg-[#091112] border border-emerald-500/15 hover:border-emerald-400/50 overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_32px_-8px_rgba(16,185,129,0.25)]"
    >
      <div className="relative aspect-[2/3] w-full bg-[#0d1719] overflow-hidden">
        {poster ? (
          <Image
            src={poster}
            alt={`${movie.title} (${year}) movie poster`}
            fill
            sizes="(max-width: 640px) 160px, (max-width: 1024px) 192px, 18vw"
            priority={priority}
            loading={priority ? undefined : "lazy"}
            // Below-the-fold posters must not compete with the hero image (the LCP element) for bandwidth.
            fetchPriority={priority ? "high" : "low"}
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-slate-500 px-4 text-center">
            {movie.title}
          </div>
        )}
        {rating && (
          <div className="absolute top-2.5 right-2.5 rounded-md bg-black/80 border border-emerald-400/30 px-2 py-0.5 text-xs font-semibold text-emerald-300">
            ★ {rating}
          </div>
        )}
      </div>

      <div className="p-3 flex flex-col gap-1">
        <h3 className="text-sm font-semibold text-slate-100 line-clamp-1 group-hover:text-emerald-300 transition-colors">
          {movie.title}
        </h3>
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>{year}</span>
          <span className="uppercase tracking-wider text-[10px] px-1.5 py-0.5 rounded bg-emerald-950/70 text-emerald-400 border border-emerald-500/20">
            {movie.original_language}
          </span>
        </div>
      </div>
    </Link>
  );
}
