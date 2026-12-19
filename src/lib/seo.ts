import type { Metadata } from "next";
import {
  TmdbMovieDetail,
  TmdbCollectionDetail,
  getImageUrl,
  resolveRegionProviders,
  extractCertification,
} from "./tmdb";
import { createSlug, createDownloadSlug } from "./slug";
import { SITE_NAME, SITE_URL } from "./site";
import type { Faq } from "./content";

export { SITE_NAME, SITE_URL };

export type MovieIntentType = "overview" | "watch" | "download";

const LANG_LABEL: Record<string, string> = {
  hi: "Hindi", ta: "Tamil", te: "Telugu", ml: "Malayalam",
  kn: "Kannada", mr: "Marathi", bn: "Bengali", pa: "Punjabi",
};

/** Estimated GB for a quality tier, from runtime and bitrate. Null when runtime is unknown. */
function sizeGb(runtime: number, mbps: number): string | null {
  if (!runtime || runtime <= 0) return null;
  return ((mbps * runtime * 60) / 8 / 1000).toFixed(1);
}

export function truncate(text: string, max = 155): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 80 ? cut.slice(0, lastSpace) : cut).replace(/[,;:\-–—\s]+$/, "")}…`;
}

/** Generic metadata builder for listing / static pages. */
export function buildPageMetadata(opts: {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
  image?: string | null;
}): Metadata {
  const url = `${SITE_URL}${opts.path}`;
  const description = truncate(opts.description);
  return {
    title: opts.title,
    description,
    alternates: { canonical: url },
    robots: opts.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: opts.title,
      description,
      url,
      locale: "en_IN",
      ...(opts.image ? { images: [{ url: opts.image }] } : {}),
    },
    twitter: { card: "summary_large_image", title: opts.title, description },
  };
}

function movieBasics(movie: TmdbMovieDetail) {
  const year = movie.release_date ? movie.release_date.slice(0, 4) : "";
  const yearLabel = year ? ` (${year})` : "";
  const slug = createSlug(movie.title, movie.id);
  const { region, providers } = resolveRegionProviders(movie);
  const ottNames = Array.from(
    new Set(
      [...(providers?.flatrate || []), ...(providers?.free || []), ...(providers?.ads || [])].map(
        (p) => p.provider_name,
      ),
    ),
  );
  const backdrop = getImageUrl(movie.backdrop_path, "w1280");
  const poster = getImageUrl(movie.poster_path, "w780");
  return { year, yearLabel, slug, region, providers, ottNames, backdrop, poster };
}

export function buildMovieSeoMetadata(movie: TmdbMovieDetail, intent: MovieIntentType): Metadata {
  const { yearLabel, slug, region, ottNames, backdrop, poster } = movieBasics(movie);
  const director = movie.credits?.crew?.find((c) => c.job === "Director")?.name;

  const images = backdrop
    ? [{ url: backdrop, width: 1280, height: 720, alt: `${movie.title}${yearLabel} backdrop` }]
    : poster
      ? [{ url: poster, alt: `${movie.title}${yearLabel} poster` }]
      : [];

  let title: string;
  let description: string;
  let path: string;

  if (intent === "watch") {
    path = `/watch/${slug}`;
    title = `Where to Watch ${movie.title}${yearLabel} Online – Streaming, Rent & Buy`;
    description = ottNames.length
      ? `${movie.title}${yearLabel} is streaming on ${ottNames.slice(0, 4).join(", ")} in ${region}. See subscription, free, rent and buy options.`
      : `Find out where to watch ${movie.title}${yearLabel}: theatrical status, digital release and OTT streaming options in India.`;
  } else if (intent === "download") {
    path = `/download/${createDownloadSlug(movie.title, movie.release_date, movie.id)}`;

    const size4k = sizeGb(movie.runtime, 12);
    const size1080 = sizeGb(movie.runtime, 5);
    const size720 = sizeGb(movie.runtime, 2.5);

    const lang =
      LANG_LABEL[movie.original_language] ??
      (movie.spoken_languages?.some((l) => l.english_name === "Hindi") ? "Hindi" : "");

    // Language only when the title is short enough that it survives SERP truncation.
    const shortTitle = movie.title.length <= 26;

    title = `Download ${movie.title}${yearLabel}${shortTitle && lang ? ` ${lang}` : ""} — Size in GB, 480p to 4K`;

    // Sizes come first so they survive truncate() at 155 characters.
    description = size4k
      ? `Download ${movie.title}${yearLabel} in 480p, 720p, 1080p or 4K. Size: 4K ~${size4k} GB, 1080p ~${size1080} GB, 720p ~${size720} GB.${
          ottNames.length ? ` Official app: ${ottNames.slice(0, 3).join(", ")}.` : ""
        }`
      : `Download ${movie.title}${yearLabel} — quality options, data cost and the official app to use.${
          ottNames.length ? ` Available on ${ottNames.slice(0, 3).join(", ")}.` : ""
        }`;
  } else {
    path = `/movie/${slug}`;
    title = `${movie.title}${yearLabel} – Cast, Rating & Where to Watch`;
    description =
      movie.overview?.trim() ||
      `${movie.title}${yearLabel}${director ? `, directed by ${director}` : ""}. Cast, audience rating, trailer and streaming availability.`;
  }

  const url = `${SITE_URL}${path}`;
  description = truncate(description);

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "video.movie",
      siteName: SITE_NAME,
      title,
      description,
      url,
      locale: "en_IN",
      releaseDate: movie.release_date || undefined,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: images.map((i) => i.url),
    },
  };
}

export function buildMovieJsonLd(movie: TmdbMovieDetail, intent: MovieIntentType, faqs: Faq[] = []) {
  const { year, slug, region } = movieBasics(movie);
  const certification = extractCertification(movie, region === "IN" ? "IN" : "US");
  const directors = movie.credits?.crew?.filter((c) => c.job === "Director") || [];
  const actors = movie.credits?.cast?.slice(0, 10) || [];
  const trailer =
    movie.videos?.results?.find((v) => v.site === "YouTube" && v.type === "Trailer" && v.official) ||
    movie.videos?.results?.find((v) => v.site === "YouTube" && v.type === "Trailer");

  const pagePath =
    intent === "watch"
      ? `/watch/${slug}`
      : intent === "download"
        ? `/download/${createDownloadSlug(movie.title, movie.release_date, movie.id)}`
        : `/movie/${slug}`;

  const movieSchema: Record<string, unknown> = {
    "@type": "Movie",
    "@id": `${SITE_URL}/movie/${slug}#movie`,
    url: `${SITE_URL}/movie/${slug}`,
    name: movie.title,
    alternateName: movie.original_title !== movie.title ? movie.original_title : undefined,
    description: movie.overview || undefined,
    image: [getImageUrl(movie.poster_path, "w780"), getImageUrl(movie.backdrop_path, "w1280")].filter(Boolean),
    datePublished: movie.release_date || undefined,
    contentRating: certification || undefined,
    duration: movie.runtime ? `PT${movie.runtime}M` : undefined,
    genre: movie.genres.map((g) => g.name),
    inLanguage: movie.spoken_languages.map((l) => l.iso_639_1),
    director: directors.map((d) => ({ "@type": "Person", name: d.name })),
    actor: actors.map((a) => ({ "@type": "Person", name: a.name })),
    productionCompany: movie.production_companies.map((c) => ({ "@type": "Organization", name: c.name })),
    sameAs: movie.imdb_id ? [`https://www.imdb.com/title/${movie.imdb_id}/`] : undefined,
    // Download page only: expose the estimated file size per quality tier.
    ...(intent === "download" &&
      movie.runtime > 0 && {
        encoding: [
          { label: "4K Ultra HD (2160p)", mbps: 12 },
          { label: "Full HD (1080p)", mbps: 5 },
          { label: "HD (720p)", mbps: 2.5 },
          { label: "Mobile Offline (480p)", mbps: 1 },
        ].map((t) => ({
          "@type": "MediaObject",
          name: `${movie.title} ${t.label}`,
          encodingFormat: "video/mp4",
          contentSize: `${sizeGb(movie.runtime, t.mbps)}GB`,
          height: t.label.match(/(\d{3,4})p/)?.[1],
        })),
      }),
    ...(trailer && {
      trailer: {
        "@type": "VideoObject",
        name: trailer.name,
        description: `Official trailer for ${movie.title}${year ? ` (${year})` : ""}`,
        thumbnailUrl: `https://i.ytimg.com/vi/${trailer.key}/hqdefault.jpg`,
        uploadDate: trailer.published_at || movie.release_date || undefined,
        embedUrl: `https://www.youtube.com/embed/${trailer.key}`,
      },
    }),
    // aggregateRating is deliberately omitted: it reflects TMDB users, not users of this site,
    // and Google's structured-data policy asks for ratings collected on the page itself.
    // WatchAction is also omitted: FlickVerse does not host the film, so claiming a watch target is misleading.
  };

  const breadcrumbSchema = {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: movie.title, item: `${SITE_URL}/movie/${slug}` },
      ...(intent !== "overview"
        ? [
            {
              "@type": "ListItem",
              position: 3,
              name: intent === "watch" ? "Where to Watch" : "Download",
              item: `${SITE_URL}${pagePath}`,
            },
          ]
        : []),
    ],
  };

  const graph: Record<string, unknown>[] = [movieSchema, breadcrumbSchema];

  if (faqs.length > 0) {
    graph.push({
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    });
  }

  return { "@context": "https://schema.org", "@graph": graph };
}

export function buildCollectionMetadata(collection: TmdbCollectionDetail): Metadata {
  const slug = createSlug(collection.name, collection.id);
  const count = collection.parts.length;
  const title = `${collection.name} – All ${count} Movies in Order`;
  const description = truncate(
    `Complete guide to ${collection.name}: ${collection.parts.map((p) => p.title).join(", ")}. Release order, ratings and where to watch.`,
  );
  const backdrop = getImageUrl(collection.backdrop_path, "w1280");

  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}/collection/${slug}` },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title,
      description,
      url: `${SITE_URL}/collection/${slug}`,
      locale: "en_IN",
      images: backdrop ? [{ url: backdrop, width: 1280, height: 720, alt: collection.name }] : [],
    },
    twitter: { card: "summary_large_image", title, description },
  };
}