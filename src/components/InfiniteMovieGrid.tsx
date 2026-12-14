'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import type { TmdbMovieSummary } from '@/lib/tmdb';
import { MovieCard } from './MovieCard';

interface Props {
  initialMovies: TmdbMovieSummary[];
  filterParams: Record<string, string>;
  /** First N cards load eagerly (above the fold). */
  priorityCount?: number;
}

export function InfiniteMovieGrid({ initialMovies, filterParams, priorityCount = 0 }: Props) {
  const [movies, setMovies] = useState<TmdbMovieSummary[]>(initialMovies);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [hasMore, setHasMore] = useState(initialMovies.length >= 20);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // Reset list when active filters change
  useEffect(() => {
    setMovies(initialMovies);
    setPage(1);
    setHasMore(initialMovies.length >= 20);
  }, [initialMovies]);

  const loadMore = useCallback(async () => {
    if (loading || !hasMore) return;
    setLoading(true);
    const nextPage = page + 1;

    try {
      const qs = new URLSearchParams({ ...filterParams, page: String(nextPage) });
      const res = await fetch(`/api/movies?${qs.toString()}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { results?: TmdbMovieSummary[] };
      setError(false);
      const incoming = data.results || [];

      if (incoming.length === 0) {
        setHasMore(false);
      } else {
        setMovies((prev) => {
          const seen = new Set(prev.map((m) => m.id));
          const deduped = incoming.filter((m) => !seen.has(m.id));
          return [...prev, ...deduped];
        });
        setPage(nextPage);
        setHasMore(incoming.length >= 20);
      }
    } catch {
      // Stop auto-loading on failure (otherwise the observer retries in a tight loop); offer a manual retry.
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [loading, hasMore, page, filterParams]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore || error) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void loadMore();
        }
      },
      { rootMargin: '300px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [loadMore, hasMore, error]);

  if (movies.length === 0) {
    return <p className="text-sm text-slate-400">No titles matched your filter criteria.</p>;
  }

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-4">
        {movies.map((movie, i) => (
          <MovieCard key={movie.id} movie={movie} priority={i < priorityCount} />
        ))}
      </div>

      <div ref={sentinelRef} className="flex flex-col items-center justify-center py-6 gap-3">
        {loading && (
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
            Loading more movies...
          </p>
        )}
        {error && <p className="text-xs text-amber-400">Couldn’t load more titles. Please try again.</p>}
        {!loading && hasMore && (
          <button
            type="button"
            onClick={() => void loadMore()}
            className="px-5 py-2.5 rounded-xl bg-[#0b1618] border border-emerald-400/35 text-emerald-300 text-xs font-semibold hover:bg-emerald-500/15 transition cursor-pointer"
          >
            {error ? 'Retry' : 'Load More Movies'}
          </button>
        )}
        {!hasMore && (
          <p className="text-xs text-slate-500">You’ve reached the end of this category.</p>
        )}
      </div>
    </div>
  );
}