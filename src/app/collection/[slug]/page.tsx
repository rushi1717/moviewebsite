import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound, permanentRedirect } from "next/navigation";
import { getCollectionDetails, getMovieFullDetails, getTrendingMovies, isTmdbNotFound, safe, type TmdbMovieSummary } from "@/lib/tmdb";
import { getImageUrl } from "@/lib/image";
import { extractIdFromSlug, createSlug } from "@/lib/slug";
import { buildCollectionMetadata } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import { MovieCard } from "@/components/MovieCard";
import { JsonLd } from "@/components/JsonLd";

export const revalidate = 86400;

const SEED_MOVIES = 30;
const SEED_CHUNK = 5;

/**
 * NEW: TMDB has no "popular collections" endpoint, so seed from the collections that the
 * trending films belong to. Bounded to 30 lookups in batches of 5. Everything else renders
 * on demand (dynamicParams stays true) and gets picked up by the static snapshot.
 */
export async function generateStaticParams() {
  const trending = await safe(getTrendingMovies(), [] as TmdbMovieSummary[]);
  const seeds = trending.slice(0, SEED_MOVIES);
  const found = new Map<number, string>();

  for (let i = 0; i < seeds.length; i += SEED_CHUNK) {
    const batch = seeds.slice(i, i + SEED_CHUNK);
    const details = await Promise.all(batch.map((m) => safe(getMovieFullDetails(m.id), null)));
    for (const d of details) {
      const c = (d as { belongs_to_collection?: { id: number; name: string } } | null)?.belongs_to_collection;
      if (c?.id && c?.name && !found.has(c.id)) found.set(c.id, c.name);
    }
  }

  return [...found].map(([id, name]) => ({ slug: createSlug(name, id) }));
}

export const dynamicParams = true;

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const id = extractIdFromSlug(slug);
  if (!id) return { robots: { index: false } };
  try {
    return buildCollectionMetadata(await getCollectionDetails(id));
  } catch {
    return { title: "Movie collection" };
  }
}

export default async function CollectionPage({ params }: PageProps) {
  const { slug } = await params;
  const id = extractIdFromSlug(slug);
  if (!id) notFound();

  let collection;
  try {
    collection = await getCollectionDetails(id);
  } catch (err) {
    if (isTmdbNotFound(err)) notFound();
    throw err;
  }

  const canonicalSlug = createSlug(collection.name, collection.id);
  if (slug !== canonicalSlug) permanentRedirect(`/collection/${canonicalSlug}`);

  const sortedParts = [...collection.parts].sort((a, b) =>
    (a.release_date || "9999").localeCompare(b.release_date || "9999"),
  );
  const backdrop = getImageUrl(collection.backdrop_path, "w780");

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ItemList",
        name: collection.name,
        description: collection.overview || undefined,
        numberOfItems: sortedParts.length,
        itemListElement: sortedParts.map((movie, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          url: `${SITE_URL}/movie/${createSlug(movie.title, movie.id)}`,
          name: movie.title,
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: collection.name, item: `${SITE_URL}/collection/${canonicalSlug}` },
        ],
      },
    ],
  };

  const released = sortedParts.filter((m) => m.release_date);
  const first = released[0];
  const last = released[released.length - 1];

  return (
    <div className="space-y-10 pb-12">
      <JsonLd data={jsonLd} />

      <section className="relative py-14 border-b border-emerald-500/20">
        {backdrop && <Image src={backdrop} alt="" aria-hidden="true" fill priority sizes="100vw" className="object-cover opacity-30" />}
        <div className="absolute inset-0 bg-gradient-to-t from-[#050809] via-[#050809]/80 to-transparent" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 space-y-3">
          <nav aria-label="Breadcrumb" className="text-xs text-slate-400 flex items-center gap-2">
            <Link prefetch={false} href="/" className="hover:text-emerald-300">Home</Link>
            <span aria-hidden="true">/</span>
            <span className="text-emerald-300" aria-current="page">{collection.name}</span>
          </nav>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white">{collection.name}</h1>
          {collection.overview && <p className="text-sm sm:text-base text-slate-300 max-w-3xl">{collection.overview}</p>}
          {first && last && (
            <p className="text-sm text-slate-400 max-w-3xl">
              The {collection.name} has {sortedParts.length} {sortedParts.length === 1 ? "film" : "films"} listed on
              TMDB, from {first.title} ({first.release_date.slice(0, 4)})
              {last.id !== first.id ? ` to ${last.title} (${last.release_date.slice(0, 4)})` : ""}. They’re shown below in
              release order, which is the usual way to watch a series.
            </p>
          )}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <h2 className="text-xl font-bold text-white mb-5">
          All movies in release order ({sortedParts.length} {sortedParts.length === 1 ? "film" : "films"})
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
          {sortedParts.map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
          ))}
        </div>
      </section>
    </div>
  );
}