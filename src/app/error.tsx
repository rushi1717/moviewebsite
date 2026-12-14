"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-20 text-center space-y-5">
      <p className="text-xs font-bold uppercase tracking-widest text-amber-400">Temporary problem</p>
      <h1 className="text-3xl sm:text-4xl font-extrabold text-white">Movie data is unavailable right now</h1>
      <p className="text-sm sm:text-base text-slate-400">
        We couldn’t reach our movie database. This is usually temporary. Please try again in a moment.
      </p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-5 py-2.5 text-sm font-extrabold text-slate-950 cursor-pointer"
        >
          Try again
        </button>
        <Link prefetch={false} href="/" className="rounded-xl bg-[#0b1618] border border-emerald-500/25 px-5 py-2.5 text-sm font-bold text-emerald-300">
          Go to Home
        </Link>
      </div>
    </div>
  );
}
