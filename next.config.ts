import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

// 'unsafe-inline' is required for Next's inline hydration scripts unless you adopt nonce-based CSP
// (which makes every page dynamic). JSON-LD blocks are not executed, so they are unaffected.

const csp = [
  "default-src 'self'",
  // Ad networks rotate script/creative domains, so a per-host allow-list silently breaks ads.
  // Any https script is allowed; tighten again if you drop ads.
  "script-src 'self' 'unsafe-inline' https:",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https:",
  "frame-src https:",
  "media-src 'self' https: data: blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value:
      "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  },
  // allow-popups keeps window.opener for popups the page opens, which popunder ads need.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  ...(isProd
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=31536000; includeSubDomains",
        },
        { key: "Content-Security-Policy", value: csp },
      ]
    : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // Inlines the small (~11 KB) CSS file into the HTML, removing the render-blocking stylesheet request.
  experimental: { inlineCss: true },
  allowedDevOrigins: ["10.95.165.249", "localhost", "127.0.0.1"],
  images: {
    // TMDB already serves pre-sized variants, and optimising through Next would make the *server*
    // fetch image.tmdb.org (fails where TMDB is blocked). A custom loader keeps fetching in the
    // browser but still gives next/image a responsive srcset.
    loader: "custom",
    loaderFile: "./src/lib/tmdb-image-loader.ts",
    // Make next/image's candidate widths line up with TMDB's real sizes (w92/154/185/342/500/780/1280).
    // Without this, a 160px card on a 1.75x phone asked for "384" and the loader had to round up to w500.
    // (imageSizes must stay below the smallest deviceSizes entry.)
    imageSizes: [92, 154, 185, 342, 500, 780],
    deviceSizes: [828, 1080, 1280, 1920],
    remotePatterns: [
      { protocol: "https", hostname: "image.tmdb.org", pathname: "/t/p/**" },
    ],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        // API responses should never be framed or sniffed, and are cached only briefly at the edge.
        source: "/api/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
    ];
  },
};

export default nextConfig;
