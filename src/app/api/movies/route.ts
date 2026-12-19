import { NextRequest, NextResponse } from "next/server";
import {
  searchMovies,
  discoverMovies,
  getTrendingIndiaMovies,
  getTrendingMovies,
  getNowPlayingMovies,
  getUpcomingMovies,
  getTopRatedMovies,
  getTrendingTv,
  describeError,
  type TmdbMovieSummary,
} from "@/lib/tmdb";

/* ------------------------- tiny in-memory rate limiter ------------------------- */
// Per-instance only (serverless instances do not share memory). Put a WAF / edge rate limit in
// front of this for real protection; this stops trivial abuse and accidental loops.
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 90;
const hits = new Map<string, { count: number; reset: number }>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  }
  const entry = hits.get(ip);
  if (!entry || entry.reset < now) {
    hits.set(ip, { count: 1, reset: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_REQUESTS;
}

/* ----------------------------- input validation ----------------------------- */
const RE_GENRE = /^\d{1,6}([,|]\d{1,6}){0,4}$/;
const RE_YEAR = /^(19|20)\d{2}$/;
const RE_DECADE = /^(19|20)\d0$/;
const RE_LANG = /^[a-z]{2,3}(\|[a-z]{2,3}){0,5}$/;
const RE_OTT = /^\d{1,5}$/;
const INDUSTRIES = new Set(["bollywood", "south", "hollywood"]);
const SORTS = new Set(["rating", "popularity"]);

function pick(value: string | null, re: RegExp): string {
  return value && re.test(value) ? value : "";
}

export async function GET(req: NextRequest) {
  // CHANGED: cf-connecting-ip is set by Cloudflare and needs no parsing. Fall back for local dev.
  const ip =
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";

  if (rateLimited(ip)) {
    return NextResponse.json(
      { results: [], error: "Too many requests" },
      // CHANGED: don't let a 429 get cached.
      {
        status: 429,
        headers: { "Retry-After": "60", "Cache-Control": "no-store" },
      },
    );
  }

  const sp = req.nextUrl.searchParams;
  const page = Math.min(
    500,
    Math.max(1, Math.floor(Number(sp.get("page"))) || 1),
  ); // TMDB max page = 500
  const type = sp.get("type") || "";
  const q = (sp.get("q") || "").trim().slice(0, 100);
  const industry = INDUSTRIES.has(sp.get("industry") || "")
    ? (sp.get("industry") as string)
    : "";
  const genre = pick(sp.get("genre"), RE_GENRE);
  const year = pick(sp.get("year"), RE_YEAR);
  const decade = pick(sp.get("decade"), RE_DECADE);
  const lang = pick(sp.get("lang"), RE_LANG);
  const ott = pick(sp.get("ott"), RE_OTT);
  const sort = SORTS.has(sp.get("sort") || "")
    ? (sp.get("sort") as string)
    : "";
  const category = (sp.get("category") || "").slice(0, 30);
  const sortBy = sort === "rating" ? "vote_average.desc" : "popularity.desc";

  // CHANGED: 3600 to match next.config.ts, so the two don't fight.
  const cacheHeaders = {
    "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
  };

  try {
    if (type === "trending-tv") {
      const tv = (await getTrendingTv()).slice(0, 4).map((s) => ({
        id: s.id,
        title: s.name,
        poster_path: s.poster_path,
        release_date: s.first_air_date || "",
        vote_average: s.vote_average || 0,
        media_type: "tv" as const,
      }));
      return NextResponse.json(
        { results: tv, page: 1 },
        { headers: cacheHeaders },
      );
    }

    if (type === "trending-movies") {
      const movies = (await getTrendingIndiaMovies(1)).slice(0, 10);
      return NextResponse.json(
        { results: movies, page: 1 },
        { headers: cacheHeaders },
      );
    }

    let results: TmdbMovieSummary[] = [];

    if (q) {
      results = (await searchMovies(q, page)).results;
    } else if (industry === "bollywood") {
      results = (
        await discoverMovies({
          originCountry: "IN",
          lang: "hi",
          year,
          sortBy,
          page,
        })
      ).results;
    } else if (industry === "south") {
      results = (
        await discoverMovies({
          originCountry: "IN",
          lang: "ta|te|ml|kn",
          sortBy,
          page,
        })
      ).results;
    } else if (industry === "hollywood") {
      results = (await discoverMovies({ lang: "en", sortBy, page })).results;
    } else if (ott) {
      results = (await discoverMovies({ ottProviderId: ott, sortBy, page }))
        .results;
    } else if (category === "now-playing" || category === "now-playing-in") {
      results = await getNowPlayingMovies("IN", page);
    } else if (category === "upcoming" || category === "upcoming-in") {
      results = await getUpcomingMovies("IN", page);
    } else if (category === "top-rated") {
      results = await getTopRatedMovies(page);
    } else if (category === "trending") {
      results = await getTrendingMovies("week", page);
    } else if (genre || year || decade || lang) {
      results = (
        await discoverMovies({
          genre: genre || undefined,
          year: year || undefined,
          decade: decade || undefined,
          lang: lang || undefined,
          sortBy,
          page,
        })
      ).results;
    } else {
      results = await getTrendingIndiaMovies(page);
    }

    return NextResponse.json({ results, page }, { headers: cacheHeaders });
  } catch (err) {
    console.error("[api/movies] upstream failure:", describeError(err));
    // 502: the problem is the upstream (TMDB), not this server or the caller.
    return NextResponse.json(
      { results: [], page, error: "Upstream unavailable" },
      // CHANGED: a cached 502 would outlive the outage.
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
