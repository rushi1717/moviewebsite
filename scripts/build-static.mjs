#!/usr/bin/env node
/**
 * Builds the weekly "static snapshot" of FlickVerse.
 *
 * Run it AFTER `opennextjs-cloudflare build` and BEFORE the upload.
 *
 *   1. starts the freshly built site locally
 *   2. decides which pages to pre-build (pinned + sitemap pages + popular TMDB movies)
 *   3. saves each page's HTML into .open-next/assets/_static/...
 *
 * worker.ts then serves those files first, so a visit to a pre-built page runs no Next.js code
 * (no CPU-limit errors). Pages that are not in the snapshot fall back to the normal Worker.
 * Because every deploy replaces the whole asset set, pages that drop out of the list disappear
 * automatically the next time this runs.
 *
 * Settings (environment variables, all optional):
 *   STATIC_MAX_MOVIES   popular movies to add (each gives 3 pages: movie, watch, download)  default 300
 *   STATIC_MAX_PAGES    hard cap on total pages                                          default 3000
 *   STATIC_CONCURRENCY  parallel page renders                                            default 3
 *   STATIC_PORT         local port used while crawling                                   default 3100
 *   STATIC_OUT          output folder                                    default .open-next/assets/_static
 * Needs TMDB_API_READ_ACCESS_TOKEN (or TMDB_API_KEY), same as the site itself.
 */
import { spawn } from "node:child_process";
import { mkdir, writeFile, readFile, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import process from "node:process";

/* NEW: Node does not read .env files. Load the same ones Next loads, without overriding real env. */
for (const file of [".env.local", ".env.production", ".env"]) {
  try {
    process.loadEnvFile(file);
  } catch {}
}

const PORT = Number(process.env.STATIC_PORT || 3100);
const ORIGIN = `http://127.0.0.1:${PORT}`;
const OUT_DIR = process.env.STATIC_OUT || ".open-next/assets/_static";
const MAX_MOVIES = Number(process.env.STATIC_MAX_MOVIES || 300);
const MAX_PAGES = Number(process.env.STATIC_MAX_PAGES || 3000);
const CONCURRENCY = Number(process.env.STATIC_CONCURRENCY || 3);
const MIN_OK_RATIO = 0.6; // below this the job fails, so a broken snapshot is never deployed
const TMDB = (process.env.TMDB_API_BASE || "https://api.themoviedb.org/3").replace(/\/$/, "");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log("[static]", ...a);

/* Same slug rules as src/lib/slug.ts: keep in sync if that file changes. */
function createSlug(title, id) {
  const clean = String(title)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${clean || "title"}-${id}`;
}
function createDownloadSlug(title, releaseDate, id) {
  const year = releaseDate ? releaseDate.slice(0, 4) : "";
  return createSlug(year ? `${title} ${year}` : title, id);
}

/* ---------------------------- TMDB lists ---------------------------- */

async function tmdb(endpoint, params = {}) {
  const url = new URL(TMDB + endpoint);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  const headers = { Accept: "application/json" };
  if (process.env.TMDB_API_READ_ACCESS_TOKEN) headers.Authorization = `Bearer ${process.env.TMDB_API_READ_ACCESS_TOKEN}`;
  else if (process.env.TMDB_API_KEY) url.searchParams.set("api_key", process.env.TMDB_API_KEY);
  else throw new Error("Set TMDB_API_READ_ACCESS_TOKEN (or TMDB_API_KEY)");

  let last;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { headers, signal: AbortSignal.timeout(15000) });
      if (res.ok) return await res.json();
      if (res.status !== 429 && res.status < 500) throw new Error(`TMDB ${res.status} ${endpoint}`);
      last = new Error(`TMDB ${res.status} ${endpoint}`);
    } catch (e) {
      last = e;
    }
    await sleep(500 * 2 ** attempt);
  }
  throw last;
}

/** Movie lists, in priority order. Pages are interleaved so one list cannot crowd out the others. */
const SOURCES = [
  { endpoint: "/trending/movie/week", params: {}, pages: 3 },
  { endpoint: "/movie/now_playing", params: { region: "IN" }, pages: 3 },
  { endpoint: "/discover/movie", params: { with_original_language: "hi", region: "IN", sort_by: "popularity.desc" }, pages: 6 },
  { endpoint: "/discover/movie", params: { with_original_language: "te", region: "IN", sort_by: "popularity.desc" }, pages: 6 },
  { endpoint: "/discover/movie", params: { with_original_language: "ta", region: "IN", sort_by: "popularity.desc" }, pages: 6 },
  { endpoint: "/discover/movie", params: { with_original_language: "ml", region: "IN", sort_by: "popularity.desc" }, pages: 4 },
  { endpoint: "/discover/movie", params: { with_original_language: "kn", region: "IN", sort_by: "popularity.desc" }, pages: 4 },
  { endpoint: "/movie/popular", params: { region: "IN" }, pages: 15 },
  { endpoint: "/movie/top_rated", params: {}, pages: 5 },
];

async function collectMovies() {
  const lists = [];
  for (const src of SOURCES) {
    const items = [];
    for (let page = 1; page <= src.pages; page++) {
      try {
        const data = await tmdb(src.endpoint, { ...src.params, include_adult: "false", page });
        items.push(...(data.results || []));
        await sleep(120);
      } catch (e) {
        log(`skipping ${src.endpoint} page ${page}: ${e.message}`);
        break;
      }
    }
    lists.push(items);
  }
  const seen = new Set();
  const out = [];
  for (let i = 0; out.length < MAX_MOVIES; i++) {
    let any = false;
    for (const list of lists) {
      if (i >= list.length) continue;
      any = true;
      const m = list[i];
      if (!m || !m.id || !m.title || !m.poster_path || m.adult || seen.has(m.id)) continue;
      seen.add(m.id);
      out.push(m);
      if (out.length >= MAX_MOVIES) break;
    }
    if (!any) break;
  }
  return out;
}

/* ------------------------------ Server ------------------------------ */

/**
 * Spawn the Next CLI through `node` instead of the `npx` shim. On Windows `npx` is a .cmd file
 * and bare spawn() cannot find it (ENOENT); this needs no PATH lookup and no shell.
 */
function startServer() {
  const require = createRequire(import.meta.url);
  const nextPkg = require.resolve("next/package.json");
  const nextBin = path.join(path.dirname(nextPkg), "dist", "bin", "next");

  const child = spawn(process.execPath, [nextBin, "start", "-p", String(PORT), "-H", "127.0.0.1"], {
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", NODE_ENV: "production" },
  });
  child.on("error", (e) => log("server spawn failed:", e.message));
  child.stdout.on("data", () => {});
  child.stderr.on("data", (d) => {
    const s = String(d);
    if (/error/i.test(s) && !/tmdb/i.test(s)) process.stderr.write(s);
  });
  return child;
}

async function waitForServer() {
  for (let i = 0; i < 90; i++) {
    try {
      const r = await fetch(`${ORIGIN}/robots.txt`, { signal: AbortSignal.timeout(3000) });
      if (r.ok) return;
    } catch {}
    await sleep(1000);
  }
  throw new Error("Local server did not start within 90 s. Did `opennextjs-cloudflare build` run first?");
}

/* ---------------------------- Page list ----------------------------- */

async function pinnedPaths() {
  try {
    const raw = JSON.parse(await readFile("static-pinned.json", "utf8"));
    return (raw.paths || []).filter((p) => typeof p === "string" && p.startsWith("/"));
  } catch {
    log("no static-pinned.json found (that is fine)");
    return [];
  }
}

async function sitemapPaths() {
  try {
    const res = await fetch(`${ORIGIN}/sitemap.xml`, { signal: AbortSignal.timeout(120000) });
    const xml = await res.text();
    const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1].replace(/&amp;/g, "&")).pathname);
    if (paths.length) return paths;
  } catch (e) {
    log("sitemap fetch failed:", e.message);
  }
  return ["/", "/download", "/tv", "/about", "/contact", "/privacy", "/dmca"];
}

function normalise(p) {
  let x = p.split("#")[0].split("?")[0];
  if (x.length > 1 && x.endsWith("/")) x = x.slice(0, -1);
  return x;
}

/* ------------------------------ Crawl ------------------------------- */

function fileFor(p) {
  return path.join(OUT_DIR, p === "/" ? "index.html" : `${p.replace(/^\//, "")}.html`);
}

/**
 * CHANGED: follow redirects and key the file off `res.url`, not off the requested path.
 * A non-canonical slug answers 308, and the canonical destination is what belongs in the
 * snapshot — that also avoids depending on a Location header that is not always readable.
 */
async function snapshot(p) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(ORIGIN + p, {
        redirect: "follow",
        headers: { "user-agent": "FlickVerse-static-builder", accept: "text/html" },
        signal: AbortSignal.timeout(90000),
      });

      if (res.status !== 200) return { ok: false, why: `status ${res.status}` };
      if (!(res.headers.get("content-type") || "").includes("text/html")) return { ok: false, why: "not html" };

      const finalPath = normalise(new URL(res.url).pathname);
      const html = await res.text();
      if (html.length < 2000 || !html.includes("</html>")) return { ok: false, why: "incomplete html" };

      const file = fileFor(finalPath);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, html);
      return { ok: true, path: finalPath, bytes: html.length };
    } catch (e) {
      if (attempt === 1) return { ok: false, why: e.message };
      await sleep(1500);
    }
  }
  return { ok: false, why: "unknown" };
}

async function main() {
  await rm(OUT_DIR, { recursive: true, force: true });
  await mkdir(OUT_DIR, { recursive: true });

  const server = startServer();
  const stop = () => server.kill("SIGTERM");
  process.on("exit", stop);
  try {
    log("starting local server on port", PORT);
    await waitForServer();

    if (!process.env.TMDB_API_READ_ACCESS_TOKEN && !process.env.TMDB_API_KEY) {
      log("WARNING: no TMDB credentials found — movie pages will not be added to the snapshot");
    }

    const [pinned, fromSitemap, movies] = await Promise.all([pinnedPaths(), sitemapPaths(), collectMovies()]);
    log(`pinned: ${pinned.length}, sitemap: ${fromSitemap.length}, popular movies: ${movies.length}`);

    const ordered = [];
    const seen = new Set();
    const add = (p) => {
      const x = normalise(p);
      if (!x || seen.has(x)) return;
      if (!/^[a-z0-9\-/]*$/.test(x)) return; // worker.ts only looks up plain lowercase paths
      if (x.startsWith("/person/") || x.startsWith("/api/") || x.startsWith("/embed/") || x.startsWith("/search") || x.startsWith("/watchlist")) return;
      seen.add(x);
      ordered.push(x);
    };
    pinned.forEach(add);
    fromSitemap.forEach(add);
    for (const m of movies) {
      add(`/movie/${createSlug(m.title, m.id)}`);
      add(`/watch/${createSlug(m.title, m.id)}`);
      add(`/download/${createDownloadSlug(m.title, m.release_date, m.id)}`);
    }
    const pages = ordered.slice(0, MAX_PAGES);
    log(`rendering ${pages.length} pages with ${CONCURRENCY} workers (this takes a while)`);

    let next = 0, done = 0, okCount = 0, bytes = 0;
    const saved = [];
    const failed = [];
    const started = Date.now();
    async function worker() {
      while (next < pages.length) {
        const p = pages[next++];
        const r = await snapshot(p);
        done++;
        // Record where the page actually landed, not where we asked for it.
        if (r.ok) { okCount++; bytes += r.bytes; saved.push(r.path); }
        else failed.push(`${p} (${r.why})`);
        if (done % 100 === 0) log(`${done}/${pages.length} done, ${okCount} saved, ${Math.round((Date.now() - started) / 1000)}s`);
      }
    }
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));

    await writeFile(
      path.join(OUT_DIR, "manifest.json"),
      JSON.stringify({ generatedAt: new Date().toISOString(), count: saved.length, paths: saved }),
    );

    log(`saved ${okCount}/${pages.length} pages, ${(bytes / 1048576).toFixed(1)} MB`);
    if (failed.length) log(`skipped ${failed.length} pages, first 15:\n  ` + failed.slice(0, 15).join("\n  "));

    if (okCount < 20 || okCount / pages.length < MIN_OK_RATIO) {
      throw new Error(`Only ${okCount}/${pages.length} pages rendered: refusing to deploy a broken snapshot.`);
    }
  } finally {
    stop();
  }
}

main().catch((e) => {
  console.error("[static] FAILED:", e.message);
  process.exit(1);
});