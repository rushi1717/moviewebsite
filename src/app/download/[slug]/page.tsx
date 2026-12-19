import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound, permanentRedirect } from "next/navigation";
import {
  loadMovie,
  getMovieSafe,
  resolveRegionProviders,
  getTrendingIndiaMovies,
  getNowPlayingMovies,
  getTrendingMovies,
  safe,
} from "@/lib/tmdb";
import { getImageUrl } from "@/lib/image";
import { extractIdFromSlug, createSlug, createDownloadSlug } from "@/lib/slug";
import { buildMovieSeoMetadata, buildMovieJsonLd } from "@/lib/seo";
import { buildDownloadFaqs, getMovieFacts } from "@/lib/content";
import { profileFor } from "@/lib/streaming";
import { StreamingAvailability } from "@/components/StreamingAvailability";
import { MovieCard } from "@/components/MovieCard";
import { JsonLd } from "@/components/JsonLd";
import { TrailerEmbed } from "@/components/TrailerEmbed";
import { AdBanner } from "@/components/ads/AdBanner";

export const revalidate = 86400;
export const dynamicParams = true;

const OFFLINE_LABEL: Record<string, string> = {
  yes: "Offline download available",
  "paid-only": "Download on paid tiers only",
  limited: "Download on higher tiers only",
  no: "No offline download",
};

type PageProps = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const [india, nowPlaying, trending] = await Promise.all([
    safe(getTrendingIndiaMovies(), []),
    safe(getNowPlayingMovies(), []),
    safe(getTrendingMovies("week"), []),
  ]);
  const seen = new Set<number>();
  const params: { slug: string }[] = [];
  for (const movie of [...india, ...nowPlaying, ...trending]) {
    if (!movie?.id || !movie?.title || seen.has(movie.id)) continue;
    seen.add(movie.id);
    params.push({ slug: createDownloadSlug(movie.title, movie.release_date, movie.id) });
  }
  return params;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const id = extractIdFromSlug(slug);
  if (!id) return { robots: { index: false } };
  const movie = await getMovieSafe(id);
  if (!movie) return { title: "Download movie – official options" };
  return buildMovieSeoMetadata(movie, "download");
}

export default async function DownloadMoviePage({ params }: PageProps) {
  const { slug } = await params;
  const id = extractIdFromSlug(slug);
  if (!id) notFound();

  const movie = await loadMovie(id);
  const canonicalSlug = createSlug(movie.title, movie.id);
  const downloadSlug = createDownloadSlug(movie.title, movie.release_date, movie.id);
  if (slug !== downloadSlug) permanentRedirect(`/download/${downloadSlug}`);

  const year = movie.release_date ? movie.release_date.slice(0, 4) : "";
  const { region, providers } = resolveRegionProviders(movie);
  const facts = getMovieFacts(movie);
  const faqs = buildDownloadFaqs(movie);
  const jsonLd = buildMovieJsonLd(movie, "download", faqs);

  const unique = <T extends { provider_id: number }>(list: T[]) =>
    Array.from(new Map(list.map((p) => [p.provider_id, p])).values());
  const subscription = unique([...(providers?.flatrate || [])]);
  const free = unique([...(providers?.free || []), ...(providers?.ads || [])]);
  const buyRent = unique([...(providers?.buy || []), ...(providers?.rent || [])]);
  const hasOfficial = subscription.length + free.length + buyRent.length > 0;
  const names = (l: { provider_name: string }[]) =>
    l.map((p) => p.provider_name).slice(0, 3).join(", ");

  const bestWay =
    free.length > 0
      ? {
          tone: "free",
          title: "Watch it free",
          text: `${movie.title} is free to watch with ads on ${names(free)} in ${region}. No subscription or purchase needed.`,
        }
      : subscription.length > 0
        ? {
            tone: "sub",
            title: "Included with a subscription",
            text: `If you already have ${names(subscription)}, ${movie.title} is included at no extra cost. Check the app for an offline Download button.`,
          }
        : buyRent.length > 0
          ? {
              tone: "pay",
              title: "Rent or buy",
              text: `${movie.title} isn’t free or on a subscription service in ${region}. You can rent or buy it on ${names(buyRent)}; check the store for the current price.`,
            }
          : null;

  const trailer =
    movie.videos?.results?.find(
      (v) => v.site === "YouTube" && v.type === "Trailer" && v.official,
    ) || movie.videos?.results?.find((v) => v.site === "YouTube" && v.type === "Trailer");

  const trendingIndia = (await safe(getTrendingIndiaMovies(), []))
    .filter((m) => m.id !== movie.id)
    .slice(0, 6);

  const hasRuntime = movie.runtime > 0;
  const calcGb = (mbps: number) => (mbps * movie.runtime * 60) / 8 / 1000;
  const storageNote = (gb: number) => {
    const pct = Math.round((gb / 128) * 100);
    return gb >= 24
      ? `${pct}% of a 128 GB phone — tight on 64 GB`
      : `${pct}% of a 128 GB phone`;
  };

  const tiers = !hasRuntime
    ? []
    : [
        { name: "4K Ultra HD (2160p)", codec: "Typically HEVC (H.265)", mbps: 12, pirateMbps: 8 },
        { name: "Full HD (1080p)", codec: "Typically H.264 or HEVC", mbps: 5, pirateMbps: 2.2 },
        { name: "HD (720p)", codec: "Typically H.264", mbps: 2.5, pirateMbps: 1.1 },
        { name: "Mobile Offline (480p)", codec: "Typically H.264", mbps: 1, pirateMbps: 0.55 },
      ].map((t) => ({ ...t, gb: calcGb(t.mbps), pirateGb: calcGb(t.pirateMbps) }));

  const audioLangs = movie.spoken_languages.map((l) => l.english_name).filter(Boolean);
  const officialLink = providers?.link || null;

  const poster = getImageUrl(movie.poster_path, "w342");
  const label = `${movie.title}${year ? ` (${year})` : ""}`;

  const director = movie.credits?.crew?.find((c) => c.job === "Director");
  const topCast = (movie.credits?.cast ?? []).slice(0, 4);

  const seenRec = new Set<number>();
  const related = [
    ...(movie.recommendations?.results ?? []),
    ...(movie.similar?.results ?? []),
  ]
    .filter((rec) => {
      if (!rec?.id || rec.id === movie.id || !rec.poster_path || seenRec.has(rec.id))
        return false;
      seenRec.add(rec.id);
      return true;
    })
    .sort((a, b) => {
      const aLang = a.original_language === movie.original_language ? 1 : 0;
      const bLang = b.original_language === movie.original_language ? 1 : 0;
      if (aLang !== bLang) return bLang - aLang;
      return (b.vote_count ?? 0) - (a.vote_count ?? 0);
    })
    .slice(0, 6);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <JsonLd data={jsonLd} />

      <nav aria-label="Breadcrumb" className="text-xs text-slate-400 flex items-center gap-2">
        <Link prefetch={false} href="/" className="hover:text-emerald-300">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link prefetch={false} href="/download" className="hover:text-emerald-300">
          Download
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-emerald-300" aria-current="page">
          {movie.title}
        </span>
      </nav>

      <header className="grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-6 items-start">
        {poster && (
          <div className="relative aspect-[2/3] w-36 sm:w-full mx-auto rounded-xl overflow-hidden border border-emerald-500/30 bg-[#091112]">
            <Image
              src={poster}
              alt={`${label} poster`}
              fill
              priority
              sizes="160px"
              className="object-cover"
            />
          </div>
        )}
        <div className="space-y-3">
          <h1 className="text-2xl sm:text-4xl font-extrabold text-white">
            {label} Download Full Movie — 480p, 720p, 1080p &amp; 4K
          </h1>

          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-lg bg-emerald-500/15 border border-emerald-400/40 px-2.5 py-1 font-bold text-emerald-300">
              480p · 720p · 1080p · 4K sizes
            </span>
            <span className="rounded-lg bg-[#0d181a] border border-slate-700 px-2.5 py-1 text-slate-200">
              Official app links
            </span>
            {movie.runtime > 0 && (
              <span className="rounded-lg bg-[#0d181a] border border-slate-700 px-2.5 py-1 text-slate-200">
                {Math.floor(movie.runtime / 60)}h {movie.runtime % 60}m
              </span>
            )}
            {facts.certification && (
              <span className="rounded-lg bg-[#0d181a] border border-slate-700 px-2.5 py-1 text-slate-200">
                {facts.certification}
              </span>
            )}
          </div>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            {hasOfficial
              ? `Download ${movie.title} in 480p, 720p, 1080p or 4K from ${[
                  ...free,
                  ...subscription,
                  ...buyRent,
                ]
                  .map((p) => p.provider_name)
                  .filter((n, i, a) => a.indexOf(n) === i)
                  .slice(0, 5)
                  .join(", ")} — sizes below, so you know exactly how much data and space it costs.`
              : movie.status === "Released"
                ? `${movie.title} has no official download, rental or purchase listing in ${region} yet. The sizes below still apply once it lands.`
                : `${movie.title} hasn’t been released digitally yet (status: ${movie.status}${movie.release_date ? `, release date ${movie.release_date}` : ""}), so there is nothing to download yet.`}
          </p>
          
          {officialLink && (
            <div className="flex flex-wrap gap-2">
              <a
                href="#sizes"
                className="px-5 py-2.5 rounded-xl bg-[#0b1618] border border-emerald-400/35 text-emerald-200 text-sm font-semibold"
              >
                Sizes ↓
              </a>
              <a
                href={officialLink}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-bold text-sm shadow-[0_0_25px_rgba(16,185,129,0.3)]"
              >
                ⬇ Open official app ↗
              </a>
            </div>
          )}
        </div>
      </header>

      {hasRuntime && (
        <section
          id="sizes"
          aria-labelledby="specs-heading"
          className="rounded-2xl bg-[#091112] border border-emerald-500/20 overflow-hidden scroll-mt-6"
        >
          <div className="p-5 border-b border-emerald-500/15">
            <h2 id="specs-heading" className="text-lg font-bold text-white">
              {movie.title} download size by quality — 480p, 720p, 1080p and 4K
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Runtime: {movie.runtime} min
              {audioLangs.length > 0 && ` • Audio: ${audioLangs.join(", ")}`}
            </p>
          </div>
          <ul className="divide-y divide-emerald-500/10">
            {tiers.map((t) => (
              <li
                key={t.name}
                className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="font-semibold text-emerald-300">{t.name}</p>
                  <p className="text-xs text-slate-400">
                    {t.codec} • ~{t.mbps} Mbps
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className="inline-block rounded-lg bg-[#0d181a] border border-slate-700 px-2.5 py-1 text-xs font-mono text-slate-200">
                      ~{t.gb.toFixed(1)} GB
                    </span>
                    <p className="text-[11px] text-slate-500 mt-1">{storageNote(t.gb)}</p>
                  </div>
                  {officialLink ? (
                    <a
                      href={officialLink}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-bold text-xs whitespace-nowrap"
                    >
                      Download ↗
                    </a>
                  ) : (
                    <span className="px-4 py-2 rounded-xl border border-slate-700 text-slate-500 text-xs whitespace-nowrap">
                      Not listed yet
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>

          <div className="p-4 sm:p-5 border-t border-emerald-500/10 space-y-3">
            <h3 className="text-sm font-bold text-white">
              Free &quot;download&quot; sites vs the official app
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="text-left text-slate-400">
                    <th scope="col" className="py-1.5 pr-3 font-semibold">Quality</th>
                    <th scope="col" className="py-1.5 pr-3 font-semibold">Free sites</th>
                    <th scope="col" className="py-1.5 font-semibold">Official app</th>
                  </tr>
                </thead>
                <tbody>
                  {tiers.map((t) => (
                    <tr key={t.name} className="border-t border-emerald-500/10">
                      <th scope="row" className="py-1.5 pr-3 text-left font-medium text-slate-300">
                        {t.name.replace(/\s*\(.*\)/, "")}
                      </th>
                      <td className="py-1.5 pr-3 text-slate-400">
                        ~{t.pirateGb.toFixed(1)} GB
                      </td>
                      <td className="py-1.5 text-emerald-300 font-semibold">
                        ~{t.gb.toFixed(1)} GB
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-slate-500">
              Free sites compress hard — same quality label, much lower bitrate and more
              artefacts. Official files are bigger because the bitrate is real. Sizes are
              estimates from runtime and typical bitrates; actual quality offered depends on
              the platform, your plan and your device.
            </p>
          </div>
        </section>
      )}

      {bestWay && (
        <section
          aria-labelledby="best-heading"
          className={`rounded-2xl border p-5 ${
            bestWay.tone === "free"
              ? "bg-emerald-500/10 border-emerald-400/50"
              : bestWay.tone === "sub"
                ? "bg-cyan-500/10 border-cyan-400/40"
                : "bg-[#091112] border-slate-600"
          }`}
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
            Cheapest way to watch
          </p>
          <h2 id="best-heading" className="text-lg sm:text-xl font-extrabold text-white mt-1">
            {bestWay.title}
          </h2>
          <p className="text-sm text-slate-200 mt-1 leading-relaxed">{bestWay.text}</p>
        </section>
      )}

      {hasOfficial && (
        <section
          aria-labelledby="options-heading"
          className="rounded-2xl bg-[#091112] border border-emerald-500/20 p-6 space-y-5"
        >
          <h2 id="options-heading" className="text-lg font-bold text-white">
            Where to download {movie.title} ({region})
          </h2>
          <p className="text-xs text-slate-400 -mt-3">
            Downloads expire after about 30 days on most services and must be finished
            within 48 hours of starting. Plan around that.
          </p>
          {[
            {
              title: "Watch free (with ads)",
              note: "No payment needed. Offline download depends on the app.",
              list: free,
            },
            {
              title: "Included with a subscription",
              note: "Use the in-app Download button (availability set by the service).",
              list: subscription,
            },
            {
              title: "Rent or buy",
              note: "Purchased or rented titles can usually be downloaded in the store’s app.",
              list: buyRent,
            },
          ]
            .filter((g) => g.list.length > 0)
            .map((g) => (
              <div key={g.title}>
                <h3 className="text-sm font-semibold text-emerald-300">{g.title}</h3>
                <p className="text-xs text-slate-400 mb-2">{g.note}</p>
                <ul className="flex flex-wrap gap-2">
                  {g.list.map((p) => {
                    const logo = getImageUrl(p.logo_path, "w92");
                    const inner = (
                      <>
                        {logo ? (
                          <Image
                            src={logo}
                            alt={`${p.provider_name} logo`}
                            width={32}
                            height={32}
                            loading="lazy"
                            className="rounded-lg"
                          />
                        ) : (
                          <span
                            aria-hidden="true"
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-[11px] font-bold text-emerald-300"
                          >
                            {p.provider_name.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                        <span className="flex flex-col">
                          <span>{p.provider_name}</span>
                          <span className="text-[10px] text-slate-500">
                            {OFFLINE_LABEL[profileFor(p.provider_id).offline]}
                          </span>
                        </span>
                        {officialLink && (
                          <span aria-hidden="true" className="text-emerald-400">↗</span>
                        )}
                      </>
                    );
                    const cls =
                      "flex items-center gap-2.5 rounded-xl bg-[#0d181a] border border-slate-700 px-3 py-2 text-xs sm:text-sm font-medium text-slate-100";
                    return (
                      <li key={p.provider_id}>
                        {officialLink ? (
                          <a
                            href={officialLink}
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                            title={`Open ${movie.title} on ${p.provider_name} (via JustWatch)`}
                            className={`${cls} hover:border-emerald-400/60 hover:bg-emerald-500/10 transition`}
                          >
                            {inner}
                          </a>
                        ) : (
                          <div className={cls}>{inner}</div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          <p className="text-xs text-slate-500">
            Data from TMDB / JustWatch; it can lag behind real catalogues. FlickVerse
            doesn’t host or distribute video files.
          </p>
        </section>
      )}
      <AdBanner />

      <section aria-labelledby="how-heading" className="max-w-3xl space-y-3">
        <h2 id="how-heading" className="text-xl font-bold text-white">
          How to download {movie.title} safely
        </h2>
        <ol className="list-decimal pl-5 space-y-1.5 text-sm text-slate-300 leading-relaxed">
          <li>Check the size table above and pick a quality your phone can hold.</li>
          <li>Choose an official platform from the list above.</li>
          <li>
            Open its app (downloads are normally app-only) and search for “{movie.title}”.
          </li>
          <li>
            Tap <strong className="text-slate-100">Download</strong> (subscription) or
            buy/rent it first, then watch offline from the Downloads tab.
          </li>
        </ol>
        <p className="text-xs text-slate-500">
          Platform-wise steps:{" "}
          <Link href="/download/how-to-download-on-jiohotstar" className="text-emerald-400 hover:underline">
            JioHotstar
          </Link>
          {", "}
          <Link href="/download/how-to-download-on-netflix" className="text-emerald-400 hover:underline">
            Netflix
          </Link>
          {", "}
          <Link href="/download/how-to-download-on-prime-video" className="text-emerald-400 hover:underline">
            Prime Video
          </Link>
          . Downloads stay inside the app — there is no file to move to your PC.
        </p>
      </section>

      {(movie.overview || director) && (
        <section aria-labelledby="about-heading" className="max-w-3xl space-y-2">
          <h2 id="about-heading" className="text-xl font-bold text-white">
            About {label}
          </h2>
          {movie.overview && (
            <p className="text-sm text-slate-300 leading-relaxed">{movie.overview}</p>
          )}
          {director && (
            <p className="text-sm text-slate-400">
              Directed by{" "}
              <Link
                prefetch={false}
                href={`/person/${createSlug(director.name, director.id)}`}
                className="text-emerald-300 hover:underline"
              >
                {director.name}
              </Link>
              {topCast.length > 0 && (
                <>
                  {" "}· Starring{" "}
                  {topCast.map((c, i) => (
                    <span key={c.id}>
                      {i > 0 && (i === topCast.length - 1 ? " and " : ", ")}
                      <Link
                        prefetch={false}
                        href={`/person/${createSlug(c.name, c.id)}`}
                        className="text-emerald-300 hover:underline"
                      >
                        {c.name}
                      </Link>
                    </span>
                  ))}
                </>
              )}
            </p>
          )}
        </section>
      )}

      {trailer && (
        <section aria-labelledby="trailer-heading" className="space-y-3">
          <h2 id="trailer-heading" className="text-xl font-bold text-white">
            Watch the {movie.title} trailer
          </h2>
          <TrailerEmbed videoId={trailer.key} title={trailer.name} />
        </section>
      )}

      <StreamingAvailability
        movieTitle={movie.title}
        releaseDate={movie.release_date}
        status={movie.status}
        region={region}
        providers={providers}
      />

      <section aria-labelledby="faq-heading" className="max-w-3xl">
        <h2 id="faq-heading" className="text-xl font-bold text-white mb-4">
          {movie.title} download: frequently asked questions
        </h2>
        <div className="space-y-3">
          {faqs.map((f) => (
            <details
              key={f.q}
              className="group rounded-xl bg-[#091112] border border-emerald-500/15 p-4 open:border-emerald-400/40"
            >
              <summary className="cursor-pointer list-none text-sm font-semibold text-slate-100 flex items-center justify-between gap-3">
                {f.q}
                <span
                  className="text-emerald-400 transition-transform group-open:rotate-45"
                  aria-hidden="true"
                >
                  +
                </span>
              </summary>
              <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {related.length > 0 && (
        <section aria-labelledby="more-heading">
          <h2 id="more-heading" className="text-xl font-bold text-white mb-4">
            Download sizes for similar movies
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
            {related.map((rec) => (
              <MovieCard
                key={rec.id}
                movie={rec}
                href={`/download/${createDownloadSlug(rec.title, rec.release_date, rec.id)}`}
              />
            ))}
          </div>
        </section>
      )}

      {trendingIndia.length > 0 && (
        <section aria-labelledby="trend-heading">
          <h2 id="trend-heading" className="text-xl font-bold text-white mb-4">
            Trending in India this week
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
            {trendingIndia.map((m) => (
              <MovieCard
                key={m.id}
                movie={m}
                href={`/download/${createDownloadSlug(m.title, m.release_date, m.id)}`}
              />
            ))}
          </div>
        </section>
      )}

      <div className="flex flex-wrap gap-3">
        <Link
          prefetch={false}
          href={`/movie/${canonicalSlug}`}
          className="px-5 py-2.5 rounded-xl bg-[#0b1618] border border-emerald-400/35 text-emerald-200 text-sm font-semibold"
        >
          ← Cast, Trailer &amp; Details
        </Link>
        <Link
          prefetch={false}
          href={`/watch/${canonicalSlug}`}
          className="px-5 py-2.5 rounded-xl bg-[#0b1618] border border-slate-700 text-slate-200 text-sm font-semibold"
        >
          Where to Watch →
        </Link>
      </div>
    </div>
  );
}