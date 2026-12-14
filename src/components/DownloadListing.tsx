import Link from "next/link";
import type { TmdbMovieSummary } from "@/lib/tmdb";
import { createDownloadSlug } from "@/lib/slug";
import { MovieCard } from "@/components/MovieCard";

/** Shared body for /download/language|genre|year landing pages. */
export function DownloadListing({
  h1,
  intro,
  movies,
  related,
}: {
  h1: string;
  intro: string;
  movies: TmdbMovieSummary[];
  related: { label: string; href: string }[];
}) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <nav aria-label="Breadcrumb" className="text-xs text-slate-400 flex items-center gap-2">
        <Link prefetch={false} href="/" className="hover:text-emerald-300">Home</Link>
        <span aria-hidden="true">/</span>
        <Link prefetch={false} href="/download" className="hover:text-emerald-300">Download</Link>
      </nav>
      <div className="border-b border-emerald-500/20 pb-5 space-y-2">
        <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">{h1}</h1>
        <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">{intro}</p>
        <p className="text-[11px] text-slate-500">
          Official options only. FlickVerse does not host video files. Ranked by current popularity on TMDB.
        </p>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5 sm:gap-4">
        {movies.map((m, i) => (
          <MovieCard
            key={m.id}
            movie={m}
            priority={i < 6}
            href={`/download/${createDownloadSlug(m.title, m.release_date, m.id)}`}
          />
        ))}
      </div>
      <nav aria-label="Related download pages" className="pt-4 border-t border-emerald-500/15">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-3">More download pages</h2>
        <ul className="flex flex-wrap gap-2">
          {related.map((r) => (
            <li key={r.href}>
              <Link prefetch={false} href={r.href} className="inline-block rounded-lg bg-[#0b1618] border border-cyan-500/20 px-3 py-1.5 text-xs text-slate-300 hover:border-cyan-400 hover:text-cyan-300 transition">
                {r.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
