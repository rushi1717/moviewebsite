/**
 * Custom next/image loader for TMDB artwork.
 *
 * The browser fetches straight from image.tmdb.org (nothing goes through our server, so this keeps
 * working on networks where the server can't reach TMDB), but next/image can now emit a real
 * `srcset`, so each device downloads the smallest TMDB size that still looks sharp.
 */
const SIZES = [92, 154, 185, 342, 500, 780];

export default function tmdbImageLoader({
  src,
  width,
  quality
}: {
  src: string;
  width: number;
  quality?: number;
}): string {
  const m = src.match(
    /^(https:\/\/image\.tmdb\.org\/t\/p)\/(w\d+|original)(\/.+)$/,
  );
  if (!m) return src; // not a TMDB URL: leave untouched
  const [, base, current, path] = m;
  // Only backdrops are published above w780, so keep a wide size only if the caller asked for one.
  const wantsWide = current === "w1280" || current === "original";
  if (width > 780 && wantsWide) return `${base}/${current}${path}`;
  const size = SIZES.find((s) => s >= width) ?? 780;
  return `${base}/w${size}${path}`;
}
