import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { getTrendingTv } from "@/lib/tmdb";
import { getImageUrl } from "@/lib/image";
import { createSlug } from "@/lib/slug";
import { buildPageMetadata } from "@/lib/seo";

export const revalidate = 1800;

export const metadata: Metadata = buildPageMetadata({
  title: "Trending TV Shows & Web Series This Week",
  description:
    "The TV shows and web series people are watching most this week, with ratings, seasons, networks and similar series.",
  path: "/tv",
});

export default async function TvIndexPage() {
  const shows = await getTrendingTv();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="border-b border-emerald-500/20 pb-5 space-y-1.5">
        <span className="inline-block rounded-full bg-cyan-500/15 border border-cyan-400/35 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-cyan-300">
          TV &amp; Web Series
        </span>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">Trending TV Shows &amp; Web Series</h1>
        <p className="text-xs sm:text-sm text-slate-400 max-w-2xl leading-relaxed">
          The series that audiences are watching most this week, ranked by TMDB’s trending score and refreshed every 30
          minutes. Open a show for its overview, seasons, network and similar series.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5 sm:gap-4">
        {shows.map((show, i) => {
          const img = getImageUrl(show.poster_path, "w342");
          return (
            <Link prefetch={false}
              key={show.id}
              href={`/tv/${createSlug(show.name, show.id)}`}
              className="rounded-xl bg-[#091214] border border-emerald-500/15 overflow-hidden hover:border-emerald-400/40 transition"
            >
              <div className="relative aspect-[2/3] w-full bg-[#0d181a]">
                {img && (
                  <Image
                    src={img}
                    alt={`${show.name} poster`}
                    fill
                    sizes="(max-width: 640px) 50vw, 18vw"
                    priority={i < 4}
                    className="object-cover object-top"
                  />
                )}
              </div>
              <div className="p-2.5">
                <h2 className="text-xs sm:text-sm font-semibold text-white truncate">{show.name}</h2>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {show.first_air_date ? show.first_air_date.slice(0, 4) : "Series"}
                  {show.vote_average ? ` • ★ ${show.vote_average.toFixed(1)}` : ""}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
