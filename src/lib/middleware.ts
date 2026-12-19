import { NextResponse, type NextRequest } from "next/server";

/**
 * Edge URL normalisation. Runs on every request, so it does string work only — no fetch, no TMDB,
 * no JSON parsing. Everything here is designed to terminate the request before a React render.
 *
 * Canonical host comes from NEXT_PUBLIC_SITE_URL at build time. Host redirects are skipped on
 * workers.dev preview URLs and localhost so previews stay usable.
 */

const CANONICAL_HOST = (() => {
  const raw = process.env.NEXT_PUBLIC_SITE_URL;
  if (!raw) return "www.flickverse.in";
  try {
    return new URL(raw).host;
  } catch {
    return "www.flickverse.in";
  }
})();

// Hosts that should be folded into the canonical host. Add every alternate hostname you own.
const ALIAS_HOSTS = new Set([CANONICAL_HOST.replace(/^www\./, ""), CANONICAL_HOST]);

// Path prefixes that are already static assets or handled elsewhere.
const SKIP_PREFIXES = [
  "/_next/",
  "/_static/",
  "/api/",
  "/ad-frame/",
  "/opengraph-image",
  "/icon",
  "/apple-icon",
];

function shouldSkip(pathname: string): boolean {
  if (SKIP_PREFIXES.some((p) => pathname.startsWith(p))) return true;
  if (pathname === "/robots.txt" || pathname === "/sitemap.xml") return true;
  // Anything with a file extension in the last segment (favicon.ico, sw.js, ...).
  const last = pathname.slice(pathname.lastIndexOf("/") + 1);
  if (last.includes(".")) return true;
  return false;
}

export function middleware(request: NextRequest) {
  if (request.method !== "GET" && request.method !== "HEAD") return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  if (shouldSkip(pathname)) return NextResponse.next();

  const host = request.headers.get("host") ?? "";
  const isPreview = host.endsWith(".workers.dev") || host.startsWith("localhost") || host.startsWith("127.0.0.1");
  const isHttps = request.headers.get("x-forwarded-proto") === "https";

  // Build the canonical path once: collapse duplicate slashes, drop a trailing slash, lowercase.
  let canonicalPath = pathname.replace(/\/{2,}/g, "/");
  if (canonicalPath.length > 1 && canonicalPath.endsWith("/")) {
    canonicalPath = canonicalPath.slice(0, -1);
  }
  const lowered = canonicalPath.toLowerCase();
  if (lowered !== canonicalPath) canonicalPath = lowered;

  const hostNeedsFix = !isPreview && ALIAS_HOSTS.has(host) && host !== CANONICAL_HOST;
  const protoNeedsFix = !isPreview && isHttps === false;

  if (hostNeedsFix || protoNeedsFix || canonicalPath !== pathname) {
    const target = new URL(request.url);
    target.protocol = "https:";
    if (!isPreview) target.host = CANONICAL_HOST;
    target.pathname = canonicalPath;
    // search is already carried by request.url, but re-apply in case pathname normalisation dropped it.
    target.search = search;

    // Guard: if we somehow computed the same URL, pass through instead of looping.
    if (target.pathname + target.search !== pathname + search || target.host !== host) {
      return NextResponse.redirect(target, 301);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Run on page routes only. _next internals, the R2 asset prefix, the ad iframe, the
     * generated image routes and anything with a file extension are excluded by both the
     * matcher and shouldSkip().
     */
    "/((?!_next/|_static/|ad-frame/|api/|favicon.ico|robots.txt|sitemap.xml).*)",
  ],
};