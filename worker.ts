
import openNext from "./.open-next/worker.js";
export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from "./.open-next/worker.js";

function edgeTtl(pathname: string): number {
  if (pathname === "/sitemap.xml" || pathname === "/robots.txt") return 86400;
  if (pathname.startsWith("/api/")) return 900;
  if (pathname.startsWith("/search")) return 600;
  if (/^\/(movie|watch|download|tv|person|collection)\//.test(pathname)) return 21600; // 6 h
  return 1800;
}

const BROWSER_TTL = 120;

const CACHEABLE_TYPES = ["text/html", "text/x-component", "application/json", "application/xml", "text/xml", "text/plain"];

export default {
  async fetch(request: Request, env: unknown, ctx: { waitUntil(p: Promise<unknown>): void }) {
    const run = () => (openNext as { fetch: (...a: unknown[]) => Promise<Response> }).fetch(request, env, ctx);

    if (request.method !== "GET") return run();

    const url = new URL(request.url);
    const isRsc = request.headers.has("rsc");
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

    const type = response.headers.get("content-type") || "";
    const cacheable =
      (response.status === 200 || response.status === 404) &&
      !response.headers.has("set-cookie") &&
      CACHEABLE_TYPES.some((t) => type.includes(t));

    if (!cacheable) return response;

    const toStore = new Response(response.clone().body, response);
    toStore.headers.set("Cache-Control", `public, max-age=${response.status === 404 ? 600 : edgeTtl(url.pathname)}`);
    toStore.headers.delete("Vary");
    toStore.headers.delete("Set-Cookie");
    ctx.waitUntil(cache.put(cacheKey, toStore).catch(() => undefined));

    const out = new Response(response.body, response);
    out.headers.set("Cache-Control", `public, max-age=${BROWSER_TTL}`);
    out.headers.set("X-Edge-Cache", "MISS");
    return out;
  },
};
