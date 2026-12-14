# FlickVerse — Next.js movie discovery for India

## Quick start

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev
```

Required: `TMDB_API_READ_ACCESS_TOKEN` (or `TMDB_API_KEY`), `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_CONTACT_EMAIL`.

## If you see `fetch failed ... ConnectTimeoutError ... api.themoviedb.org`

Your network cannot reach TMDB (several Indian ISPs, notably Jio, interfere with it). Test with:

```bash
curl -m 10 -v https://api.themoviedb.org/3/configuration
```

Options: use a different network or VPN for local development; deploy to a host whose network can reach TMDB; or run
a small proxy you control and set `TMDB_API_BASE=https://your-proxy.example.com/3`.
The app now retries, times out after 8 s, serves stale data when it has some, and shows a friendly error page instead of crashing.

## Scripts

- `npm run typecheck` – TypeScript check
- `npm run build` / `npm start`

See `CHANGES.md` for everything that was changed and why.
