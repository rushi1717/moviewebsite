export default function DetailLoading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="relative h-48 sm:h-72 w-full rounded-2xl bg-[#091315] border border-emerald-500/15 cv-shimmer" />

      <div className="flex flex-col sm:flex-row gap-6 -mt-20 sm:-mt-28 relative z-10 px-2 sm:px-4">
        <div className="w-32 sm:w-44 aspect-[2/3] rounded-2xl bg-[#0b1618] border border-emerald-500/20 shrink-0 cv-shimmer" />

        <div className="flex-1 space-y-4 pt-2 sm:pt-20">
          <div className="flex gap-2">
            <div className="h-6 w-20 rounded-full bg-emerald-500/15" />
            <div className="h-6 w-24 rounded-full bg-white/10" />
          </div>
          <div className="h-8 sm:h-10 w-2/3 rounded-xl bg-white/10" />
          <div className="space-y-2 max-w-2xl">
            <div className="h-3.5 w-full rounded bg-white/10" />
            <div className="h-3.5 w-full rounded bg-white/10" />
            <div className="h-3.5 w-3/4 rounded bg-white/10" />
          </div>
          <div className="flex gap-3 pt-2">
            <div className="h-10 w-32 rounded-xl bg-emerald-500/25" />
            <div className="h-10 w-32 rounded-xl bg-white/10" />
          </div>
        </div>
      </div>
    </div>
  );
}