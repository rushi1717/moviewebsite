export default function HomeLoading() {
  return (
    <div className="space-y-12 pb-12">
      {/* Hero Skeleton */}
      <section className="relative min-h-[480px] sm:h-[560px] lg:h-[640px] w-full overflow-hidden border-b border-emerald-500/15 bg-[#071012] cv-shimmer">
        <div className="absolute inset-0 bg-gradient-to-t from-[#050809] via-[#050809]/65 to-transparent" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 h-full flex flex-col justify-end pb-8 sm:pb-12 pt-24 space-y-4">
          <div className="h-6 w-44 rounded-full bg-emerald-500/15 border border-emerald-400/20" />
          <div className="h-9 sm:h-14 w-3/4 max-w-2xl rounded-xl bg-white/10" />
          <div className="space-y-2 max-w-xl">
            <div className="h-3.5 w-full rounded bg-white/10" />
            <div className="h-3.5 w-4/5 rounded bg-white/10" />
          </div>
          <div className="flex flex-wrap gap-3 pt-2">
            <div className="h-10 w-28 rounded-xl bg-emerald-500/25" />
            <div className="h-10 w-40 rounded-xl bg-white/10" />
            <div className="h-10 w-36 rounded-xl bg-white/10" />
          </div>
        </div>
      </section>

      {/* Horizontal Carousel Row Skeletons (Mobile & Desktop) */}
      {[1, 2, 3].map((row) => (
        <section key={row} className="max-w-7xl mx-auto px-4 sm:px-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="h-6 w-44 rounded-lg bg-white/10" />
            <div className="h-4 w-20 rounded bg-emerald-500/20" />
          </div>

          <div className="flex gap-4 overflow-hidden pb-2">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="w-40 sm:w-48 shrink-0 space-y-2.5">
                <div className="relative aspect-[2/3] w-full rounded-xl bg-[#091315] border border-emerald-500/10 cv-shimmer" />
                <div className="h-3.5 w-4/5 rounded bg-white/10" />
                <div className="h-3 w-1/2 rounded bg-white/5" />
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}