import type { TmdbMovieDetail } from "./tmdb";
import { resolveRegionProviders, extractCertification } from "./tmdb";

export interface Faq {
  q: string;
  a: string;
}

function formatDate(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return date;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

function formatRuntime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h} hour${h > 1 ? "s" : ""}${m ? ` ${m} minutes` : ""}` : `${m} minutes`;
}

function formatUsd(n: number): string {
  if (n >= 1_000_000_000) return `US$${(n / 1_000_000_000).toFixed(2)} billion`;
  return `US$${Math.round(n / 1_000_000).toLocaleString("en-US")} million`;
}

function languageName(code: string): string {
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(code) || code;
  } catch {
    return code;
  }
}

function list(items: string[]): string {
  if (items.length <= 1) return items.join("");
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

export function getMovieFacts(movie: TmdbMovieDetail) {
  const year = movie.release_date ? movie.release_date.slice(0, 4) : "";
  const directors = (movie.credits?.crew || []).filter((c) => c.job === "Director").map((c) => c.name);
  const writers = Array.from(
    new Set(
      (movie.credits?.crew || [])
        .filter((c) => ["Screenplay", "Writer", "Story"].includes(c.job))
        .map((c) => c.name),
    ),
  ).slice(0, 3);
  const cast = (movie.credits?.cast || []).slice(0, 5).map((c) => c.name);
  const { region, providers } = resolveRegionProviders(movie);
  const streaming = Array.from(
    new Set([...(providers?.flatrate || []), ...(providers?.free || []), ...(providers?.ads || [])].map((p) => p.provider_name)),
  );
  const rentBuy = Array.from(new Set([...(providers?.rent || []), ...(providers?.buy || [])].map((p) => p.provider_name)));
  const certification = extractCertification(movie, region === "IN" ? "IN" : "US");
  return { year, directors, writers, cast, region, streaming, rentBuy, certification };
}

/** Data-driven editorial copy. Every sentence is derived from TMDB fields; nothing is invented. */
export function buildMovieSummary(movie: TmdbMovieDetail): string[] {
  const f = getMovieFacts(movie);
  const genres = movie.genres.map((g) => g.name.toLowerCase());
  const out: string[] = [];

  // Paragraph 1: what it is
  const bits: string[] = [];
  bits.push(
    `${movie.title}${f.year ? ` is a ${f.year}` : " is a"} ${genres.length ? list(genres.slice(0, 3)) : ""} film`.replace(/\s+/g, " ").trim(),
  );
  if (f.directors.length) bits[0] += ` directed by ${list(f.directors)}`;
  if (movie.original_language) bits[0] += `, originally made in ${languageName(movie.original_language)}`;
  bits[0] += ".";
  if (f.cast.length) bits.push(`The cast includes ${list(f.cast)}.`);
  if (movie.runtime > 0) bits.push(`It runs ${formatRuntime(movie.runtime)}${f.certification ? ` and carries a ${f.certification} certification` : ""}.`);
  out.push(bits.join(" "));

  // Paragraph 2: reception and release
  const rel: string[] = [];
  if (movie.vote_count >= 50) {
    const band =
      movie.vote_average >= 7.5 ? "strong" : movie.vote_average >= 6.5 ? "generally positive" : movie.vote_average >= 5 ? "mixed" : "lukewarm";
    rel.push(
      `Audience reception on TMDB is ${band}, with an average score of ${movie.vote_average.toFixed(1)}/10 from ${movie.vote_count.toLocaleString("en-IN")} votes.`,
    );
  } else if (movie.vote_count > 0) {
    rel.push(`It has only ${movie.vote_count} audience votes on TMDB so far, so its ${movie.vote_average.toFixed(1)}/10 score may still change.`);
  }
  if (movie.release_date) {
    rel.push(
      movie.status === "Released"
        ? `It was released on ${formatDate(movie.release_date)}.`
        : `Its listed release date is ${formatDate(movie.release_date)} and its current status is “${movie.status}”.`,
    );
  } else {
    rel.push(`No release date has been announced yet (status: ${movie.status}).`);
  }
  if (movie.budget > 0 && movie.revenue > 0) {
    rel.push(`TMDB lists a production budget of about ${formatUsd(movie.budget)} and worldwide earnings of about ${formatUsd(movie.revenue)}.`);
  }
  if (rel.length) out.push(rel.join(" "));

  // Paragraph 3: context
  const ctx: string[] = [];
  if (movie.belongs_to_collection) ctx.push(`It is part of the ${movie.belongs_to_collection.name}.`);
  const companies = movie.production_companies.slice(0, 3).map((c) => c.name);
  if (companies.length) ctx.push(`Production companies include ${list(companies)}.`);
  const themes = (movie.keywords?.keywords || []).slice(0, 5).map((k) => k.name);
  if (themes.length) ctx.push(`Themes and tags associated with the film: ${list(themes)}.`);
  if (ctx.length) out.push(ctx.join(" "));

  // Paragraph 4: availability
  if (f.streaming.length) {
    out.push(`In ${f.region}, ${movie.title} is currently listed on ${list(f.streaming)}.${f.rentBuy.length ? ` It can also be rented or bought on ${list(f.rentBuy.slice(0, 4))}.` : ""}`);
  } else if (f.rentBuy.length) {
    out.push(`In ${f.region}, ${movie.title} is not listed on a subscription service at the moment, but it can be rented or bought on ${list(f.rentBuy.slice(0, 4))}.`);
  } else {
    out.push(`We could not find ${movie.title} on any streaming, rental or purchase platform in ${f.region} right now. Availability changes often, so check back after its digital release.`);
  }

  return out;
}

export function buildMovieFaqs(movie: TmdbMovieDetail): Faq[] {
  const f = getMovieFacts(movie);
  const t = `${movie.title}${f.year ? ` (${f.year})` : ""}`;
  const faqs: Faq[] = [];

  faqs.push({
    q: `Where can I watch ${t} online?`,
    a: f.streaming.length
      ? `${t} is available to stream on ${list(f.streaming)} in ${f.region}.${f.rentBuy.length ? ` It can also be rented or bought on ${list(f.rentBuy.slice(0, 4))}.` : ""}`
      : f.rentBuy.length
        ? `${t} can be rented or bought on ${list(f.rentBuy.slice(0, 4))} in ${f.region}. It is not on a subscription service right now.`
        : `${t} is not listed on a streaming service in ${f.region} at the moment. Its current status is “${movie.status}”.`,
  });

  if (f.directors.length || f.cast.length) {
    faqs.push({
      q: `Who directed and stars in ${t}?`,
      a: `${f.directors.length ? `${movie.title} was directed by ${list(f.directors)}. ` : ""}${f.cast.length ? `The leading cast includes ${list(f.cast)}.` : ""}`.trim(),
    });
  }

  if (movie.runtime > 0) {
    faqs.push({ q: `How long is ${t}?`, a: `${movie.title} has a runtime of ${formatRuntime(movie.runtime)} (${movie.runtime} minutes).` });
  }

  if (movie.vote_count >= 50) {
    faqs.push({
      q: `What is the rating of ${t}?`,
      a: `${movie.title} has an average audience score of ${movie.vote_average.toFixed(1)} out of 10 on TMDB, based on ${movie.vote_count.toLocaleString("en-IN")} votes.${f.certification ? ` Its content certification is ${f.certification}.` : ""}`,
    });
  }

  if (movie.belongs_to_collection) {
    faqs.push({
      q: `Is ${movie.title} part of a series?`,
      a: `Yes. ${movie.title} belongs to the ${movie.belongs_to_collection.name}. See the collection page for every film in release order.`,
    });
  }

  return faqs;
}

/** FAQ for the /download page. Answers come from TMDB/JustWatch data and never promise files we don't host. */
export function buildDownloadFaqs(movie: TmdbMovieDetail): Faq[] {
  const f = getMovieFacts(movie);
  const t = `${movie.title}${f.year ? ` (${f.year})` : ""}`;
  const faqs: Faq[] = [];

  faqs.push({
    q: `How can I download ${t}?`,
    a: f.streaming.length
      ? `${t} is on ${list(f.streaming)} in ${f.region}. Subscribers can usually use the download option inside the official app to save it for offline viewing, if the service has enabled downloads for this title.${f.rentBuy.length ? ` You can also rent or buy it on ${list(f.rentBuy.slice(0, 4))}.` : ""}`
      : f.rentBuy.length
        ? `${t} can be rented or bought on ${list(f.rentBuy.slice(0, 4))} in ${f.region}. Purchased or rented titles can normally be downloaded in the store’s app.`
        : movie.status === "Released"
          ? `We couldn’t find an official download, rental or purchase option for ${t} in ${f.region} right now. Check again after its digital release.`
          : `${t} hasn’t reached streaming or digital stores yet (status: ${movie.status}), so there is no official download yet.`,
  });

  faqs.push({
    q: `Is ${movie.title} available to download in HD?`,
    a: `Video quality depends on the platform and your plan. Official apps commonly offer standard, high or HD download quality settings. FlickVerse does not host or distribute video files, so we can’t offer a file in any quality.`,
  });

  faqs.push({
    q: `Can I download ${movie.title} for free?`,
    a: `Only through official channels. Some services include downloads in a subscription, while stores charge to rent or buy. Free downloads from unofficial websites are pirated copies: they are illegal and often carry malware, so we don’t link to them.`,
  });

  faqs.push({
    q: `Does FlickVerse host ${movie.title} for download?`,
    a: `No. FlickVerse is a discovery guide. We show where ${movie.title} can be legally streamed, rented, bought or downloaded, and link you to the official source.`,
  });

  return faqs;
}
