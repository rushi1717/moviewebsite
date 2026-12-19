import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// CHANGED: built once at deploy, never rendered per request.
export const dynamic = "force-static";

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
          "/api/",
          "/embed/",
          "/ad-frame/",
          "/watchlist",
          "/search?",
          "/*.jpg$",
          "/person/",
        ],
      },
      { userAgent: NOISY_BOTS, disallow: "/" },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}