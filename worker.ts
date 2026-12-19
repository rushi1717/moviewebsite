import openNext from "./.open-next/worker.js";
export {
  DOQueueHandler,
  DOShardedTagCache,
  BucketCachePurge,
} from "./.open-next/worker.js";

function edgeTtl(pathname: string): number {
  if (pathname === "/sitemap.xml" || pathname === "/robots.txt") return 86400;
  if (pathname.startsWith("/api/")) return 900;
  if (pathname.startsWith("/search")) return 600;
  if (/^\/(movie|watch|download|tv|person|collection)\//.test(pathname))
    return 21600; // 6 h
  return 1800;
}

const BROWSER_TTL = 120;
const REDIRECT_TTL = 86400;

/* ------------------------------------------------------------------ */
/* Pre-built static pages                                              */
/* scripts/build-static.mjs saves HTML snapshots into the asset bundle  */
/* under /_static/. A hit here runs no Next.js code at all, so it       */
/* cannot hit the free plan's CPU limit. A miss falls through to Next.  */
/* ------------------------------------------------------------------ */

const TRACKING_PARAM = /^(utm_[a-z_]+|fbclid|gclid|ref|source)$/i;

const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy":
    "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self' 'unsafe-inline' https:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self' https:; frame-src https:; media-src 'self' https: data: blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'; upgrade-insecure-requests",
};

type AssetsBinding = { fetch(request: Request): Promise<Response> };

/** Maps a page URL to its snapshot file, or null if this URL can never be a snapshot. */
function staticAssetPath(url: URL): string | null {
  let p = url.pathname;
  if (p.length > 1 && p.endsWith("/")) p = p.slice(0, -1);
  if (!/^[a-z0-9\-/]*$/.test(p)) return null; // only plain lowercase page paths (also blocks "..")
  // CHANGED: ad-frame added — it never has a snapshot, so skip the wasted asset subrequest.
  if (/^\/(api|_next|_static|cdn-cgi|search|watchlist|embed|ad-frame)(\/|$)/.test(p))
    return null;
  for (const key of url.searchParams.keys())
    if (!TRACKING_PARAM.test(key)) return null;
  return p === "/" ? "/_static/index.html" : `/_static${p}.html`;
}

async function tryStatic(env: unknown, url: URL): Promise<Response | null> {
  const assets = (env as { ASSETS?: AssetsBinding } | undefined)?.ASSETS;
  const assetPath = staticAssetPath(url);
  if (!assets || !assetPath) return null;
  try {
    const res = await assets.fetch(
      new Request(new URL(assetPath, url.origin).toString(), { method: "GET" }),
    );
    if (res.status !== 200) {
      await res.body?.cancel();
      return null;
    }
    const headers = new Headers(res.headers);
    headers.set("Content-Type", "text/html; charset=utf-8");
    headers.set("Cache-Control", "public, max-age=300");
    headers.set("X-Static", "HIT");
    for (const [k, v] of Object.entries(SECURITY_HEADERS))
      if (!headers.has(k)) headers.set(k, v);
    return new Response(res.body, { status: 200, headers });
  } catch {
    return null; // never let the static lookup take the site down: fall back to Next
  }
}

const CACHEABLE_TYPES = [
  "text/html",
  "text/x-component",
  "application/json",
  "application/xml",
  "text/xml",
  "text/plain",
];

export default {
  async fetch(
    request: Request,
    env: unknown,
    ctx: { waitUntil(p: Promise<unknown>): void },
  ) {
    const run = () =>
      (openNext as { fetch: (...a: unknown[]) => Promise<Response> }).fetch(
        request,
        env,
        ctx,
      );

    if (request.method !== "GET") return run();

    const url = new URL(request.url);
    const isRsc = request.headers.has("rsc");

    // 1) Pre-built static page? (normal page loads only, not Next's client-side RSC requests)
    if (!isRsc) {
      const staticHit = await tryStatic(env, url);
      if (staticHit) return staticHit;
    }

    // Next's client navigation requests always carry a `_rsc` hash; anything else is odd, so skip it.
    if (isRsc && !url.searchParams.has("_rsc")) return run();
    if (request.headers.has("authorization")) return run();

    const cache = (caches as unknown as { default: Cache }).default;
    const keyUrl = new URL(url.toString());
    if (isRsc) keyUrl.searchParams.set("__edge", "rsc");
    const cacheKey = new Request(keyUrl.toString(), { method: "GET" });

    try {
      const hit = await cache.match(cacheKey);
      if (hit) {
        const res = new Response(hit.body, hit);
        res.headers.set("Cache-Control", `public, max-age=${BROWSER_TTL}`);
        res.headers.set("X-Edge-Cache", "HIT");
        return res;
      }
    } catch {
      /* cache unavailable -> fall through to a normal render */
    }

    const response = await run();

    // CHANGED: 301/308 cached too — canonical-slug redirects used to render on every hit.
    const isRedirect = response.status === 301 || response.status === 308;
    const type = response.headers.get("content-type") || "";
    const cacheable =
      (response.status === 200 ||
        response.status === 404 ||
        isRedirect) &&
      !response.headers.has("set-cookie") &&
      (isRedirect || CACHEABLE_TYPES.some((t) => type.includes(t)));

    if (!cacheable) return response;

    const ttl = isRedirect
      ? REDIRECT_TTL
      : response.status === 404
        ? 600
        : edgeTtl(url.pathname);

    // CHANGED: stale-while-revalidate — an expired entry serves stale and refreshes behind the visitor
    // instead of making the next request pay for a full render.
    const toStore = new Response(response.clone().body, response);
    toStore.headers.set(
      "Cache-Control",
      `public, max-age=${ttl}, stale-while-revalidate=${Math.min(ttl * 4, 86400)}`,
    );
    toStore.headers.delete("Vary");
    toStore.headers.delete("Set-Cookie");
    ctx.waitUntil(cache.put(cacheKey, toStore).catch(() => undefined));

    const out = new Response(response.body, response);
    out.headers.set("Cache-Control", `public, max-age=${BROWSER_TTL}`);
    out.headers.set("X-Edge-Cache", "MISS");
    return out;
  },
};