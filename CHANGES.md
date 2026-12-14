# FlickVerse review: what was found and what changed

> Not yet compiled: the review sandbox had no network access, so `npm install` / `next build` could not be run.
> The code was syntax- and type-checked offline with TypeScript (errors that remained were only from missing
> `next`/`react` type packages). Run `npm install && npm run typecheck && npm run build` before deploying.

## 1. The `fetch failed / ConnectTimeoutError` error
**Cause:** the server could not open a connection to `api.themoviedb.org` within 10 s (both the IPv6 and IPv4
address timed out, so it is not an IPv6 problem). TMDB is blocked or interfered with by some Indian ISPs.
Every page awaited TMDB with no timeout handling, so one failed call = a crashed page.

**Fixes in code (`src/lib/tmdb.ts`):** 8 s timeout, 3 attempts with backoff, in-memory "last good" fallback,
non-critical sections degrade instead of crashing, `error.tsx` + `not-found.tsx`, build-safe sitemap, `TMDB_API_BASE` proxy option.
**Fix outside code:** use a network/host that can reach TMDB, or a proxy you control (see README).
Note: posters load from `image.tmdb.org` in the *visitor's* browser, so visitors on affected ISPs may still not see images.

## 2. Build-breaking bugs found
- `getImageUrl(..., "w185")` used a size not in the type union (TS error).
- `/api/movies` called `getNowPlayingMovies('IN', page)`, `getTopRatedMovies(page)`, `getUpcomingMovies('IN', page)` with arguments the functions did not accept; `getTrendingIndiaMovies(page)` ignored `page`, so infinite scroll repeated page 1.
- `discoverMovies` ignored `originCountry` and `ottProviderId`; `/year/[year]` passed a number to a `string` parameter.
- Infinite scroll for "now-playing"/"upcoming" used different category names than the search page, so it loaded the wrong list.
- `globals.css` had a second `@import "tailwindcss"` mid-file (invalid CSS).
- `npm run lint` used `next lint`, which no longer exists in Next 16.
- No `.gitignore` (risk of committing `.env.local` and `node_modules`). Added.

## 3. Security
- Security headers: CSP (production), HSTS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, COOP; `X-Powered-By` removed.
- **JSON-LD XSS:** `JSON.stringify` inside `dangerouslySetInnerHTML` lets a title containing `</script>` break out. All JSON-LD now goes through `jsonLdString()` (escapes `<`, `>`, `&`).
- `/api/movies`: strict validation of every parameter, page capped at 500, query length capped, per-IP rate limit (in-memory: put a WAF/edge limit in front for real protection), `502` on upstream failure instead of `500`.
- API credentials: Bearer token preferred; keys never appear in cache keys or logs.
- Contact form: it used to say "Message received" and send nothing. It now opens the visitor's mail app (header-injection safe). Wire a real backend if you want in-page sending.
- YouTube: privacy-enhanced domain, loaded only after click.

## 4. Speed
- Home hero: one `<picture>` request (the old version downloaded two images on phones, one of them TMDB's multi-MB `original`) and no client-side fade-in hiding the LCP image.
- `MovieCard` is now a server component (was ~60 client components per page).
- YouTube iframe replaced by click-to-load facade.
- `revalidate` (ISR) on every data page; `React.cache` removes duplicate TMDB calls between `generateMetadata` and the page.
- Preconnect to `image.tmdb.org`; lazy loading below the fold; smaller image sizes.

## 5. SEO
- Canonical redirects: `/movie/anything-123` now 308-redirects to the canonical slug (also watch, download, collection, person, tv).
- Unique, length-controlled titles/descriptions on every page type; self-canonical default; `en-IN`; OG/Twitter; generated OG image and favicon.
- Structured data: Movie, BreadcrumbList, FAQPage (matches visible FAQ), ItemList/CollectionPage, Person, TVSeries, Organization, WebSite.
- **Removed** structured data/claims that were misleading: fake `WatchAction`, TMDB `aggregateRating`, invented FAQ answer about "4K offline downloads", invented default "UA" certification.
- Navigation now links to real, crawlable pages (`/genre/*`, `/language/*`, `/year/*`, `/category/*`, new `/tv`) instead of ?query URLs.
- Sitemap expanded (static, genre, language, year, category, movies, TV); robots blocks `/api/`, `/search?`, `/watchlist`; search URLs noindex.
- **`/download/*` is now `noindex` and no longer in the sitemap.** It duplicated `/watch` and `/movie` with keyword-swapped titles (a doorway-page pattern) and showed invented file sizes/codecs. Easy to reverse in `seo.ts` if you disagree.
- Removed the `keywords` meta (ignored by Google).

## 6. Pages: availability check
Existing routes all have files and are linked: `/ /search /movie /watch /download /collection /person /tv /category /genre /language /year /watchlist /about /contact /privacy /dmca`.
Added: `/tv`, `not-found`, `error`, `opengraph-image`, `icon`.
Fixed dead/misleading links: "TV Shows" and "Web Series" searched *movies* for the word "series"; "Quality" (4K/1080p/720p WEB-DL) and platform links did nothing real. Quality menu removed.
"Add to Watchlist" did not exist (the page could never contain anything). Added `WatchlistButton`.
Still missing and worth adding: a 404-safe link checker in CI, `/genre`, `/language` index pages, person/TV sitemap coverage beyond trending.

## 7. Original content
- Every movie page now has an "About {title}" section and a visible FAQ generated from TMDB fields (no invented facts).
- Genre, language, category pages have hand-written introductions; year pages include data-driven text; collection pages have a descriptive summary.
- About, Privacy and DMCA pages were rewritten to be accurate to how the site actually works.
- Honest limit: generated text from the same TMDB data every competitor uses will not rank on its own. The real lever is human-written content (reviews, "best of" lists, release news, regional-language guides). `src/lib/editorial.ts` is the place to add it.

## 8. Things you should check yourself
- TMDB API terms: free API use is non-commercial; if you plan ads or other commercial use, confirm licensing with TMDB.
- The TMDB attribution notice is now in the footer (required by their terms).
- Set `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_CONTACT_EMAIL` in production.
- CSP uses `'unsafe-inline'` for scripts (needed by Next without nonces). Test in production mode (`npm run build && npm start`) and watch the console for CSP violations.
- `images.unoptimized: true` was kept on purpose (see `next.config.ts`).

## 7. Download feature (added)
- `DownloadButton` on the movie page; the watch page links to the download page.
- `/download/[slug]`: indexable, self-canonical page titled "Download <Movie> (<year>) Full Movie – Official HD Download Options". Shows only real TMDB/JustWatch provider data, a how-to, FAQ (+FAQPage JSON-LD), related download pages. No files are hosted and no piracy links are given.
- `/download` hub page (trending / in theaters / top rated), linked from nav and footer.
- Sitemap now includes `/download` and every `/download/<slug>`.
- Search: queries like "download abc movie" strip intent words, search TMDB for "abc", and show "Download abc" links to the matching download pages.
- Reverses item 5's earlier noindex of `/download/*`; unique content per page is what keeps it from being a doorway page.

## 8. Download & 4K Specs page (redesign)
- Button "Download & 4K Specs" on the movie page -> `/download/<title>-<year>-<id>` (year in the URL; old slugs 308-redirect).
- Page layout: spec table (4K / 1080p / 720p / 480p) with runtime, audio languages and estimated sizes (calculated from runtime x typical bitrate, labelled as estimates), official-source buttons, providers, how-to, FAQ.
- New ranking landing pages: `/download/language/<lang>`, `/download/genre/<genre>`, `/download/year/<year>`; linked from `/download`, all in the sitemap.
