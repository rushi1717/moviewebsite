# Static snapshot: setup guide

## What this does
Every week (and on every push) GitHub builds your site, saves the HTML of your most useful pages as
static files, and deploys them together with the Worker. `worker.ts` serves those files first, so a visit
to a pre-built page runs no Next.js code and cannot hit the free plan's CPU limit. Any page that is not
pre-built still goes to the normal Worker, exactly as before.

Pre-built pages =
1. everything in `static-pinned.json` (seeded from your top 150 GA pages),
2. the pages in your sitemap (home, genres, languages, years, categories, trending movies),
3. up to `STATIC_MAX_MOVIES` (default 600) popular movies, each with its /movie, /watch and /download page.

Pages nobody needs drop out on the next weekly run, because every deploy replaces the whole snapshot.
`/person/` pages are never pre-built.

## Files in this package (copy into your project, same folders)
- `worker.ts` (replaces the old one; the only change is the static lookup at the top of `fetch`)
- `scripts/build-static.mjs`
- `.github/workflows/static-refresh.yml`
- `static-pinned.json`

## One-time setup
1. **Put the project in a GitHub repo** (private is fine) and push it, including the files above.
2. **Create a Cloudflare API token:** Cloudflare dashboard > My Profile > API Tokens > Create Token >
   template **"Edit Cloudflare Workers"**. Copy the token. Your **Account ID** is on the Workers & Pages overview page (right side).
3. **Add GitHub secrets** (repo > Settings > Secrets and variables > Actions > *Secrets*):
   - `CLOUDFLARE_API_TOKEN`
   - `CLOUDFLARE_ACCOUNT_ID`
   - `TMDB_API_READ_ACCESS_TOKEN`
4. **Add GitHub variables** (same page, *Variables* tab):
   - `NEXT_PUBLIC_SITE_URL` = `https://flickverse.in`
   - `NEXT_PUBLIC_CONTACT_EMAIL` = your contact email
5. **Avoid double deploys:** if the Worker is connected to Git in Cloudflare (Workers & Pages > flickverse >
   Settings > Builds), disconnect it, and stop using `npm run deploy` for normal updates. A deploy
   that does not run the snapshot step removes the static pages until the next GitHub run.
6. Keep the Worker's own TMDB secret set in Cloudflare (Settings > Variables and Secrets); the Worker still needs it at runtime.

## First run
GitHub repo > Actions > "Build, snapshot and deploy" > **Run workflow**. Expect 20-60 minutes the first time.
In the log look for `[static] saved N/M pages`. The job fails on purpose (and deploys nothing) if fewer than 60% of pages render.

## Check that it works
```
curl -sI https://flickverse.in/movie/long-distance-605722 | grep -i x-static
```
`x-static: HIT` means the page came from the snapshot. No header means it went to the Worker
(normal for pages that are not pre-built, or if the snapshot step did not run).

## Test locally first (recommended)
```
npm ci
npx opennextjs-cloudflare build
STATIC_MAX_MOVIES=20 node scripts/build-static.mjs     # small run, needs TMDB_API_READ_ACCESS_TOKEN set
npx opennextjs-cloudflare preview                      # then curl -I http://localhost:8787/ and look for x-static
```

## Tuning
- More or fewer movies: set the GitHub variable `STATIC_MAX_MOVIES` (each movie = 3 files; Cloudflare's free plan allows 20,000 files per deploy, and about 0.3 MB per page, so keep total pages under ~6,000).
- Always-static pages: edit `static-pinned.json`.
- Different schedule: edit the `cron` line (it uses UTC).
- Turn it off: delete the workflow file and redeploy; `worker.ts` simply finds no snapshot and behaves as before.

## Known limits
- Static pages are a week old (listing pages such as "now playing" can lag). Run the workflow manually for a refresh.
- Next.js client-side navigation requests (not full page loads) still reach the Worker, and may fail on the free plan; the browser then falls back to a normal full page load, which is served statically.
- A page that rendered with a partly failed TMDB section is saved as it was rendered.
- Slug rules in `scripts/build-static.mjs` are copied from `src/lib/slug.ts`; change both together.
- Not yet run against your real build: I could not run `next build` or reach TMDB from my environment. The worker logic was tested with mocks; the build script and workflow were only syntax-checked. Do the local test, then a manual workflow run, before relying on it.
