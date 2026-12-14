/**
 * Serialises JSON-LD for use inside <script type="application/ld+json">.
 * Plain JSON.stringify is NOT safe there: a TMDB overview containing "</script>"
 * would close the tag and allow script injection (stored XSS via third-party data).
 */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
