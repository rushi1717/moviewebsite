import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { discoverMovies } from "@/lib/tmdb";
import { LANGUAGES } from "@/lib/editorial";
import { buildPageMetadata } from "@/lib/seo";
import { DownloadListing } from "@/components/DownloadListing";

// CHANGED: download listings do not need a 30-minute refresh.
export const revalidate = 86400;

// NEW: fixed language key set, prerendered at build.
export async function generateStaticParams() {
  return Object.keys(LANGUAGES).map((slug) => ({ slug }));
}

// NEW: unknown language 404s without a render.
export const dynamicParams = false;

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const lang = LANGUAGES[slug.toLowerCase()];
  if (!lang) return { robots: { index: false } };
  return buildPageMetadata({
    title: `Download ${lang.label} – Official HD & 4K Options`,
    description: `Download popular ${lang.label.toLowerCase()} legally: official OTT offline downloads, digital rent and buy options, with estimated file sizes for 4K, 1080p and 720p.`,
    path: `/download/language/${slug.toLowerCase()}`,
  });
}

export default async function DownloadLanguagePage({ params }: PageProps) {
  const { slug } = await params;
  const key = slug.toLowerCase();
  const lang = LANGUAGES[key];
  if (!lang) notFound();
  const { results } = await discoverMovies({ lang: lang.code, sortBy: "popularity.desc", page: 1 });
  return (
    <DownloadListing
      h1={`Download ${lang.label} – Official HD & 4K Options`}
      intro={`${lang.subtitle}. Open a title to see where it can be downloaded officially, plus estimated file sizes for 4K, 1080p and 720p.`}
      movies={results}
      related={Object.entries(LANGUAGES).filter(([s]) => s !== key).map(([s, l]) => ({ label: `Download ${l.label}`, href: `/download/language/${s}` }))}
    />
  );
}