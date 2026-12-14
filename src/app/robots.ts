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
        // Faceted/search URLs are an endless crawl space; the watchlist is per-device.
        disallow: ["/api/", "/embed/", "/watchlist", "/search?"],
      },
      { userAgent: NOISY_BOTS, disallow: "/" },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
