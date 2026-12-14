import Link from "next/link";
import { GENRES, LANGUAGES } from "@/lib/editorial";
import { SITE_NAME } from "@/lib/site";

const DISCOVER_LINKS = [
  { label: "Home", href: "/" },
  { label: "Bollywood", href: "/category/bollywood" },
  { label: "South Indian", href: "/category/south-indian" },
  { label: "Hollywood", href: "/category/hollywood" },
  { label: "Download Movies", href: "/download" },
  { label: "TV Shows", href: "/tv" },
  { label: "Watchlist", href: "/watchlist" },
];

const LEGAL_LINKS = [
  { label: "About Us", href: "/about" },
  { label: "Contact", href: "/contact" },
  { label: "DMCA", href: "/dmca" },
  { label: "Privacy Policy", href: "/privacy" },
];

const TOP_GENRES = ["action", "comedy", "drama", "horror", "romance", "sci-fi", "thriller"];

function LinkList({ items }: { items: { label: string; href: string }[] }) {
  return (
    <ul className="space-y-2 text-xs sm:text-sm">
      {items.map((item) => (
        <li key={item.href}>
          <Link prefetch={false} href={item.href} className="hover:text-emerald-300 transition-colors">
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function Footer() {
  return (
    <footer className="mt-16 border-t border-emerald-500/20 bg-[#05090a] text-slate-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-8">
          <div className="col-span-2 space-y-3">
            <Link prefetch={false} href="/" className="inline-flex items-center gap-2">
              <span className="h-8 w-8 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center text-slate-950 font-black text-xs">
                CV
              </span>
              <span className="text-base font-extrabold tracking-tight bg-gradient-to-r from-emerald-300 via-teal-200 to-cyan-300 bg-clip-text text-transparent">
                {SITE_NAME}
              </span>
              <span className="rounded bg-emerald-500/15 border border-emerald-400/35 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-300">
                IN
              </span>
            </Link>
            <p className="text-xs sm:text-sm text-slate-400 max-w-md leading-relaxed">
              Your mobile-first guide to trending Bollywood, South Indian, Hollywood and OTT releases across India.
              We list where films can be watched legally; we do not host or stream any video.
            </p>
          </div>

          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-300">Explore</h2>
            <LinkList items={DISCOVER_LINKS} />
          </div>

          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-300">Browse</h2>
            <LinkList
              items={[
                ...TOP_GENRES.map((s) => ({ label: GENRES[s].label.replace(" Movies", ""), href: `/genre/${s}` })),
                ...Object.entries(LANGUAGES)
                  .slice(0, 3)
                  .map(([s, l]) => ({ label: l.label, href: `/language/${s}` })),
              ]}
            />
          </div>

          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-300">Information</h2>
            <LinkList items={LEGAL_LINKS} />
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-emerald-500/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} {SITE_NAME}. All rights reserved.</p>
          <p className="max-w-xl">
            Film metadata and artwork are provided by{" "}
            <a href="https://www.themoviedb.org" target="_blank" rel="noopener noreferrer" className="text-emerald-400 underline underline-offset-2 hover:text-emerald-300">
              The Movie Database (TMDB)
            </a>
            .
          </p>
        </div>
      </div>
    </footer>
  );
}
