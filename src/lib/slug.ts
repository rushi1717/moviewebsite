export function createSlug(title: string, id: number): string {
  const clean = title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${clean || 'title'}-${id}`;
}

export function extractIdFromSlug(slug: string): number | null {
  const match = slug.match(/-(\d+)$/);
  if (match) return Number(match[1]);
  if (/^\d+$/.test(slug)) return Number(slug);
  return null;
}

/** Download-page slug includes the release year ("kalki-2898-ad-2024-12345"): matches how people search. */
export function createDownloadSlug(title: string, releaseDate: string | null | undefined, id: number): string {
  const year = releaseDate ? releaseDate.slice(0, 4) : "";
  return createSlug(year ? `${title} ${year}` : title, id);
}
