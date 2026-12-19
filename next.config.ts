import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com https://adservice.google.com https://aarems.org https://bancadeltempoidea.org",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://image.tmdb.org https://i.ytimg.com https://img.youtube.com https://pagead2.googlesyndication.com",
      "font-src 'self' data:",
      "connect-src 'self' https://api.themoviedb.org https://pagead2.googlesyndication.com https://ep1.adtrafficquality.google",
      "frame-src 'self' https://www.youtube-nocookie.com https://googleads.g.doubleclick.net https://tpc.googlesyndication.com https://www.google.com",
      "frame-ancestors 'self'","frame-src 'self' https://www.youtube-nocookie.com https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com https://aarems.org https://bancadeltempoidea.org",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,

  images: {
    loader: "custom",
    loaderFile: "./src/lib/tmdb-image-loader.ts",
    formats: ["image/avif", "image/webp"],
    deviceSizes: [320, 420, 640, 768, 1024, 1280, 1600],
    imageSizes: [64, 96, 128, 256, 384],
    minimumCacheTTL: 2592000,
    remotePatterns: [
      { protocol: "https", hostname: "image.tmdb.org" },
      { protocol: "https", hostname: "img.youtube.com" },
    ],
  },

  experimental: {
    inlineCss: false,
    // Cap static-generation workers: 11 saturates TMDB's rate limit, 3 keeps it honest.
    cpus: 1,
    workerThreads: false,
  },

  // One TMDB request gets 4s x 2 attempts, plus page assembly. 60s was too tight.
  staticPageGenerationTimeout: 150,

  async headers() {
    return [
      // Stacking rule first so the specific rules below override it.
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        source: "/_next/static/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/sitemap.xml",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=3600, s-maxage=3600",
          },
        ],
      },
      {
        source: "/robots.txt",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=3600, s-maxage=3600",
          },
        ],
      },
      {
        source: "/api/movies",
        headers: [
          { key: "X-Robots-Tag", value: "noindex" },
          {
            key: "Cache-Control",
            value:
              "public, max-age=60, s-maxage=3600, stale-while-revalidate=600",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
