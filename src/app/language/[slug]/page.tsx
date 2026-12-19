import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { discoverMovies } from "@/lib/tmdb";
import { LANGUAGES } from "@/lib/editorial";
import { buildPageMetadata } from "@/lib/seo";
import { InfiniteMovieGrid } from "@/components/InfiniteMovieGrid";

export const revalidate = 1800;

// NEW: fixed language key set, prerendered at build with no TMDB call.
export async function generateStaticParams() {
  return Object.keys(LANGUAGES).map((slug) => ({ slug }));
}

// NEW: unknown language 404s from the prerender manifest.
export const dynamicParams = false;

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const lang = LANGUAGES[slug.toLowerCase()];
  if (!lang) return { robots: { index: false } };
  return buildPageMetadata({
    title: `Popular ${lang.label} – Cast, Ratings & Where to Watch`,
    description: `${lang.subtitle}. Cast, ratings and streaming availability in India.`,
    path: `/language/${slug.toLowerCase()}`,
  });
}

export default async function LanguagePage({ params }: PageProps) {
  const { slug } = await params;
  const key = slug.toLowerCase();
  const lang = LANGUAGES[key];
  if (!lang) notFound();

  const { results } = await discoverMovies({ lang: lang.code, sortBy: "popularity.desc", page: 1 });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="border-b border-emerald-500/20 pb-5 space-y-2">
        <span className="inline-block rounded-full bg-cyan-500/15 border border-cyan-400/35 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-cyan-300">
          By Language
        </span>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">{lang.label}</h1>
        <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">{lang.intro}</p>
        <p className="text-[11px] text-slate-500">Ranked by current popularity on TMDB, refreshed every 30 minutes.</p>
      </div>

      <InfiniteMovieGrid key={key} initialMovies={results} filterParams={{ lang: lang.code }} priorityCount={6} />

      <nav aria-label="Other languages" className="pt-4 border-t border-emerald-500/15">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-3">More languages</h2>
        <ul className="flex flex-wrap gap-2">
          {Object.entries(LANGUAGES)
            .filter(([s]) => s !== key)
            .map(([s, l]) => (
              <li key={s}>
                <Link prefetch={false} href={`/language/${s}`} className="inline-block rounded-lg bg-[#0b1618] border border-cyan-500/20 px-3 py-1.5 text-xs text-slate-300 hover:border-cyan-400 hover:text-cyan-300 transition">
                  {l.label}
                </Link>
              </li>
            ))}
        </ul>
      </nav>
    </div>
  );
}