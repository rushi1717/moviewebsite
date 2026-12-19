import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { discoverMovies } from "@/lib/tmdb";
import { GENRES } from "@/lib/editorial";
import { buildPageMetadata } from "@/lib/seo";
import { DownloadListing } from "@/components/DownloadListing";

// CHANGED: a download listing changes when the catalogue changes, not every 30 minutes.
export const revalidate = 86400;

// NEW: fixed genre key set, prerendered at build.
export async function generateStaticParams() {
  return Object.keys(GENRES).map((slug) => ({ slug }));
}

// NEW: unknown genre 404s without a render.
export const dynamicParams = false;

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const g = GENRES[slug.toLowerCase()];
  if (!g) return { robots: { index: false } };
  return buildPageMetadata({
    title: `Download ${g.label} – Official HD & 4K Options`,
    description: `Download popular ${g.label.toLowerCase()} legally: official OTT offline downloads, digital rent and buy options, with estimated file sizes for 4K, 1080p and 720p.`,
    path: `/download/genre/${slug.toLowerCase()}`,
  });
}

export default async function DownloadGenrePage({ params }: PageProps) {
  const { slug } = await params;
  const key = slug.toLowerCase();
  const g = GENRES[key];
  if (!g) notFound();
  const { results } = await discoverMovies({ genre: g.id, sortBy: "popularity.desc", page: 1 });
  return (
    <DownloadListing
      h1={`Download ${g.label} – Official HD & 4K Options`}
      intro={`${g.description} Open a title to see where it can be downloaded officially, plus estimated file sizes for 4K, 1080p and 720p.`}
      movies={results}
      related={Object.entries(GENRES).filter(([s]) => s !== key).map(([s, x]) => ({ label: `Download ${x.label}`, href: `/download/genre/${s}` }))}
    />
  );
}