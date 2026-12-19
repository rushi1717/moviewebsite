import type { Metadata } from "next";
import Link from "next/link";
import { buildPageMetadata } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";

// CHANGED: never render at request time — this page has zero dynamic data.
export const dynamic = "force-static";

export const metadata: Metadata = buildPageMetadata({
  title: "About FlickVerse – Movie Discovery for India",
  description:
    "FlickVerse helps Indian audiences find what to watch: ratings, cast, trailers and legal streaming options for Bollywood, South Indian and Hollywood films.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-emerald-500/20 pb-4 space-y-1.5">
        <span className="inline-block rounded-full bg-emerald-500/15 border border-emerald-400/35 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
          About {SITE_NAME}
        </span>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
          Discover movies &amp; web series across India
        </h1>
      </div>

      <section className="space-y-3 text-sm sm:text-base text-slate-300 leading-relaxed">
        <h2 className="text-lg font-bold text-white">What {SITE_NAME} is</h2>
        <p>
          {SITE_NAME} is a fast, mobile-first movie and web series guide built for Indian audiences. It brings
          trending Bollywood, South Indian, Hollywood and OTT releases together in one place, so you can decide
          what to watch without opening five different apps.
        </p>
        <p>
          For each film you can see the cast and director, the audience rating, the official trailer, the runtime
          and certification, related titles from the same franchise, and the streaming services, rental stores or
          theatres where it is available in India.
        </p>
      </section>

      <section className="space-y-3 text-sm sm:text-base text-slate-300 leading-relaxed">
        <h2 className="text-lg font-bold text-white">Where our information comes from</h2>
        <p>
          Film data, images and ratings come from{" "}
          <a href="https://www.themoviedb.org" target="_blank" rel="noopener noreferrer" className="text-emerald-300 hover:underline">
            The Movie Database (TMDB)
          </a>
          , a community-maintained database. Streaming availability is supplied by JustWatch through TMDB.
          Ratings shown on {SITE_NAME} are TMDB audience scores; we do not publish our own review scores.
          Popularity lists are refreshed automatically about every 30 minutes.
        </p>
        <p>
          The summaries on each film page are generated from that data (cast, crew, runtime, release status,
          genres and availability). Nothing is invented, and if a detail is unknown we leave it out.
        </p>
        <p className="text-xs text-slate-500">
          This product uses the TMDB API but is not endorsed or certified by TMDB.
        </p>
      </section>

      <section className="space-y-3 text-sm sm:text-base text-slate-300 leading-relaxed">
        <h2 className="text-lg font-bold text-white">What we don’t do</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>We do not host, stream or link to pirated copies of films.</li>
          <li>We do not require an account. Your watchlist stays in your own browser.</li>
          <li>We do not sell your personal information.</li>
        </ul>
      </section>

      <section className="space-y-3 text-sm sm:text-base text-slate-300 leading-relaxed">
        <h2 className="text-lg font-bold text-white">Found a mistake?</h2>
        <p>
          Catalogue data is community-sourced, so errors happen. If something on a page looks wrong, tell us on
          the contact page and we’ll check it. Corrections to the underlying data can also be made directly on TMDB.
        </p>
      </section>

      <div className="pt-2 flex flex-wrap gap-3">
        <Link prefetch={false} href="/" className="rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 hover:opacity-95 transition">
          Explore Movies
        </Link>
        <Link prefetch={false} href="/contact" className="rounded-xl bg-[#0b1618] border border-emerald-500/25 px-4 py-2.5 text-xs font-bold text-emerald-300 hover:border-emerald-400 transition">
          Contact Us
        </Link>
      </div>
    </div>
  );
}