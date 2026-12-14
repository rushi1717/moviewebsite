import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { discoverMovies } from "@/lib/tmdb";
import { buildPageMetadata } from "@/lib/seo";
import { DownloadListing } from "@/components/DownloadListing";

export const revalidate = 1800;
type PageProps = { params: Promise<{ year: string }> };

function validYear(y: string): number | null {
  if (!/^(19|20)\d{2}$/.test(y)) return null;
  const n = Number(y);
  return n >= 1950 && n <= new Date().getUTCFullYear() + 1 ? n : null;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { year } = await params;
  const y = validYear(year);
  if (!y) return { robots: { index: false } };
  return buildPageMetadata({
    title: `Download ${y} Movies – Official HD & 4K Options`,
    description: `Download ${y} movies legally: official OTT offline downloads, digital rent and buy options, with estimated file sizes for 4K, 1080p and 720p.`,
    path: `/download/year/${y}`,
  });
}

export default async function DownloadYearPage({ params }: PageProps) {
  const { year } = await params;
  const y = validYear(year);
  if (!y) notFound();
  const { results } = await discoverMovies({ year: y, sortBy: "popularity.desc", page: 1 });
  const now = new Date().getUTCFullYear();
  return (
    <DownloadListing
      h1={`Download ${y} Movies – Official HD & 4K Options`}
      intro={`The most popular ${y} films, each with its official download, rent and buy options and estimated file sizes for 4K, 1080p and 720p.`}
      movies={results}
      related={Array.from({ length: 10 }, (_, i) => now + 1 - i).filter((x) => x !== y).map((x) => ({ label: `Download ${x} Movies`, href: `/download/year/${x}` }))}
    />
  );
}
