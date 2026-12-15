import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { SmartImage } from "@/components/SmartImage";
import { MovieCard } from "@/components/MovieCard";
import { JsonLd } from "@/components/JsonLd";
import {
  getPersonDetails,
  getPersonMovieCredits,
  getPopularPeople, // NEW
  isTmdbNotFound,
  safe,
  type TmdbMovieSummary,
} from "@/lib/tmdb";
import { getImageUrl } from "@/lib/image";
import { extractIdFromSlug, createSlug } from "@/lib/slug";
import { SITE_URL } from "@/lib/site";
import { truncate } from "@/lib/seo";

export const revalidate = 86400;
// NEW
export const dynamicParams = true;

type PageProps = { params: Promise<{ slug: string }> };

// NEW: prerender the popular cast list at build time.
export async function generateStaticParams() {
  const people = await safe(getPopularPeople(), []);

  const seen = new Set<number>();
  const params: { slug: string }[] = [];

  for (const person of people) {
    if (!person?.id || !person?.name || seen.has(person.id)) continue;
    seen.add(person.id);
    params.push({ slug: createSlug(person.name, person.id) });
  }

  return params;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const id = extractIdFromSlug(slug);
  if (!id) return { robots: { index: false } };
  try {
    const person = await getPersonDetails(id);
    const role = person.known_for_department
      ? ` ${person.known_for_department.toLowerCase()}`
      : "";
    const description = truncate(
      person.biography?.trim() ||
        `Movies, biography and filmography of${role} ${person.name}.`,
    );
    const title = `${person.name} – Movies, Biography & Filmography`;
    const url = `${SITE_URL}/person/${createSlug(person.name, person.id)}`;
    const image = getImageUrl(person.profile_path, "w500");
    return {
      title,
      description,
      alternates: { canonical: url },
      openGraph: {
        type: "profile",
        title,
        description,
        url,
        images: image ? [{ url: image }] : [],
      },
    };
  } catch {
    return { title: "Cast & crew" };
  }
}

export default async function PersonPage({ params }: PageProps) {
  const { slug } = await params;
  const personId = extractIdFromSlug(slug);
  if (!personId) notFound();

  let person;
  try {
    person = await getPersonDetails(personId);
  } catch (err) {
    if (isTmdbNotFound(err)) notFound();
    throw err;
  }

  const canonicalSlug = createSlug(person.name, person.id);
  if (slug !== canonicalSlug) permanentRedirect(`/person/${canonicalSlug}`);

  const credits = await safe(
    getPersonMovieCredits(personId),
    [] as TmdbMovieSummary[],
  );
  const profileUrl = getImageUrl(person.profile_path, "w500");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: person.name,
    url: `${SITE_URL}/person/${canonicalSlug}`,
    image: profileUrl || undefined,
    jobTitle: person.known_for_department || undefined,
    birthDate: person.birthday || undefined,
    birthPlace: person.place_of_birth || undefined,
    description: person.biography ? truncate(person.biography, 300) : undefined,
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      <JsonLd data={jsonLd} />

      <section className="rounded-2xl bg-[#091214] border border-emerald-500/20 p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row gap-5 sm:gap-7 items-start">
          <SmartImage
            src={profileUrl}
            alt={person.name}
            fill
            priority
            sizes="(max-width: 640px) 144px, 192px"
            fallbackLabel={person.name}
            containerClassName="relative w-36 sm:w-48 aspect-[2/3] rounded-2xl border border-emerald-500/25 shrink-0"
            className="object-cover object-top"
          />

          <div className="space-y-3 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {person.known_for_department && (
                <span className="rounded-full bg-emerald-500/15 border border-emerald-400/35 px-3 py-1 font-bold text-emerald-300">
                  {person.known_for_department}
                </span>
              )}
              {person.birthday && (
                <span className="text-slate-400">Born: {person.birthday}</span>
              )}
              {person.place_of_birth && (
                <span className="text-slate-400">
                  • {person.place_of_birth}
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              {person.name}
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-line line-clamp-6">
              {person.biography ||
                `Explore popular movies featuring ${person.name} on FlickVerse.`}
            </p>

            <div className="pt-1">
              <Link
                prefetch={false}
                href={`/search?q=${encodeURIComponent(person.name)}`}
                className="inline-block rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:opacity-95 transition"
              >
                Search All Titles
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg sm:text-2xl font-extrabold text-white">
            Movies with {person.name}
          </h2>
          <span className="text-xs text-slate-400">
            {credits.length} titles
          </span>
        </div>

        {credits.length === 0 ? (
          <p className="text-sm text-slate-400 py-6">
            No movie credits found for this profile yet.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5 sm:gap-4">
            {credits.map((movie) => (
              <MovieCard key={movie.id} movie={movie} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
