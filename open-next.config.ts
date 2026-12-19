import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Free-plan friendly: no KV / R2 / Durable Object cache. Caching is done at Cloudflare's edge instead
// (see worker.ts for HTML responses and src/lib/tmdb.ts for TMDB responses). Both are free and need no card.
export default defineCloudflareConfig({
     enableCacheInterception: true,
});
