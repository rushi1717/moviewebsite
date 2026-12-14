import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Crawlers that give a movie site no traffic but can send thousands of requests a day.
const NOISY_BOTS = [
  "AhrefsBot", "SemrushBot", "MJ12bot", "DotBot", "PetalBot", "BLEXBot", "DataForSeoBot",
  "Bytespider", "GPTBot", "CCBot", "ClaudeBot", "anthropic-ai", "Amazonbot", "meta-externalagent",
  "ImagesiftBot", "Omgilibot", "SeznamBot", "ZoominfoBot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          // Faceted/search URLs are an endless crawl space; the watchlist is per-device.
          "/api/",
          "/embed/",
          "/watchlist",
          "/search?",
          // Googlebot finds TMDB image paths (e.g. /abc123.jpg) inside page data and requests
          // them as pages, which produces 404s that each cost a full render.
          "/*.jpg$",
          // Thin pages with a huge number of URLs; about 4 in 10 crawler hits were /person/ pages.
          // Remove this line if you want person pages indexed by Google.
          "/person/",
        ],
      },
      { userAgent: NOISY_BOTS, disallow: "/" },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}