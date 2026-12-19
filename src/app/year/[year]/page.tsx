import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { discoverMovies } from "@/lib/tmdb";
import { buildPageMetadata } from "@/lib/seo";
import { InfiniteMovieGrid } from "@/components/InfiniteMovieGrid";

export const revalidate = 3600;

// NEW: single source of truth for the archive bounds, shared by validation and prerendering.
const MIN_YEAR = 1950;
const maxYear = () => new Date().getUTCFullYear() + 2;

// NEW: the year range is deterministic, so every archive page is prerendered at build.
export async function generateStaticParams() {
  const last = maxYear();
  const years: { year: string }[] = [];
  for (let y = MIN_YEAR; y <= last; y++) years.push({ year: String(y) });
  return years;
}

// NEW: /year/1949 and /year/9999 404 from the prerender manifest, no render.
export const dynamicParams = false;

type PageProps = { params: Promise<{ year: string }> };

function validYear(year: string): number | null {
  if (!/^\d{4}$/.test(year)) return null;
  const n = Number(year);
  return n >= MIN_YEAR && n <= maxYear() ? n : null;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { year } = await params;
  const n = validYear(year);
  if (!n) return { robots: { index: false } };
  return buildPageMetadata({
    title: `Best & Most Popular ${n} Movies – Ratings & Where to Watch`,
    description: `The most popular movies released in ${n}, with cast, audience ratings and where to watch them in India.`,
    path: `/year/${n}`,
  });
}

export default async function YearPage({ params }: PageProps) {
  const { year } = await params;
  const numericYear = validYear(year);
  if (!numericYear) notFound();

  const { results } = await discoverMovies({ year: numericYear, sortBy: "popularity.desc", page: 1 });

  const thisYear = new Date().getUTCFullYear();
  const nearbyYears = [numericYear - 2, numericYear - 1, numericYear, numericYear + 1].filter(
    (y) => y >= MIN_YEAR && y <= thisYear + 2,
  );
  const top = results.slice(0, 3).map((m) => m.title);
  const tense = numericYear > thisYear ? "are scheduled for" : numericYear === thisYear ? "are releasing in" : "came out in";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-emerald-500/20 pb-5">
        <div className="space-y-2">
          <span className="inline-block rounded-full bg-emerald-500/15 border border-emerald-400/35 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
            Year Archive
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">{numericYear} Movies</h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
            These are the films that {tense} {numericYear}, ordered by how many people are watching them now.
            {top.length > 0 && ` Leading the list at the moment: ${top.join(", ")}.`}{" "}
            Open any title for its cast, audience rating, trailer and streaming options in India.
          </p>
        </div>

        <nav aria-label="Nearby years" className="flex flex-wrap items-center gap-2">
          {nearbyYears.map((y) => (
            <Link prefetch={false}
              key={y}
              href={`/year/${y}`}
              aria-current={y === numericYear ? "page" : undefined}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition ${
                y === numericYear
                  ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                  : "bg-[#0b1618] border-emerald-500/20 text-slate-300 hover:border-emerald-400/50"
              }`}
            >
              {y}
            </Link>
          ))}
        </nav>
      </div>

      <InfiniteMovieGrid key={numericYear} initialMovies={results} filterParams={{ year: String(numericYear) }} priorityCount={6} />
    </div>
  );
}