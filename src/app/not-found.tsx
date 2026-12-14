import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-20 text-center space-y-5">
      <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">Error 404</p>
      <h1 className="text-3xl sm:text-5xl font-extrabold text-white">We couldn’t find that page</h1>
      <p className="text-sm sm:text-base text-slate-400">
        The movie or page you’re looking for may have been moved, renamed or never existed.
      </p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <Link prefetch={false} href="/" className="rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-5 py-2.5 text-sm font-extrabold text-slate-950">
          Go to Home
        </Link>
        <Link prefetch={false} href="/search" className="rounded-xl bg-[#0b1618] border border-emerald-500/25 px-5 py-2.5 text-sm font-bold text-emerald-300">
          Search Movies
        </Link>
      </div>
    </div>
  );
}
