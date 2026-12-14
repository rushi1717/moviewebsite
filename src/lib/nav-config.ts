export interface NavSubItem {
  label: string;
  href: string;
  badge?: string;
}

export interface NavCategory {
  id: string;
  label: string;
  icon: string;
  href: string;
  columns?: 1 | 2;
  items?: NavSubItem[];
}

// Every link points at a real, crawlable page (no ?query filter URLs).
// Keep this list at 8 entries: the desktop nav is an 8-column grid.
export const NAV_CATEGORIES: NavCategory[] = [
  { id: "home", label: "HOME", icon: "🏠", href: "/" },
  {
    id: "movies",
    label: "MOVIES",
    icon: "🎬",
    href: "/category/ott",
    columns: 1,
    items: [
      { label: "Download Movies", href: "/download", badge: "NEW" },
      { label: "Trending in India", href: "/category/ott", badge: "HOT" },
      { label: "Bollywood & Hindi", href: "/category/bollywood" },
      { label: "South Indian Cinema", href: "/category/south-indian" },
      { label: "Hollywood & English", href: "/category/hollywood" },
      { label: "In Theaters Now", href: "/search?category=now-playing" },
      { label: "Top Rated All-Time", href: "/search?category=top-rated" },
      { label: "Upcoming Releases", href: "/search?category=upcoming" },
      { label: "Franchise Collections", href: "/collection/dune-collection-726871" },
    ],
  },
  {
    id: "genre",
    label: "GENRE",
    icon: "🔗",
    href: "/genre/action",
    columns: 2,
    items: [
      { label: "Action", href: "/genre/action" },
      { label: "Adventure", href: "/genre/adventure" },
      { label: "Animation", href: "/genre/animation" },
      { label: "Comedy", href: "/genre/comedy" },
      { label: "Crime", href: "/genre/crime" },
      { label: "Documentary", href: "/genre/documentary" },
      { label: "Drama", href: "/genre/drama" },
      { label: "Fantasy", href: "/genre/fantasy" },
      { label: "Horror", href: "/genre/horror" },
      { label: "Mystery", href: "/genre/mystery" },
      { label: "Romance", href: "/genre/romance" },
      { label: "Sci-Fi", href: "/genre/sci-fi" },
      { label: "Thriller", href: "/genre/thriller" },
      { label: "War & History", href: "/genre/war" },
    ],
  },
  {
    id: "language",
    label: "LANGUAGE",
    icon: "🗣️",
    href: "/language/hindi",
    columns: 1,
    items: [
      { label: "Hindi", href: "/language/hindi" },
      { label: "Tamil", href: "/language/tamil" },
      { label: "Telugu", href: "/language/telugu" },
      { label: "Malayalam", href: "/language/malayalam" },
      { label: "Kannada", href: "/language/kannada" },
      { label: "Marathi", href: "/language/marathi" },
      { label: "English", href: "/language/english" },
    ],
  },
  {
    id: "year",
    label: "YEAR",
    icon: "📅",
    href: "/year/2026",
    columns: 2,
    items: [
      { label: "2026 Releases", href: "/year/2026", badge: "NEW" },
      { label: "2025 Movies", href: "/year/2025" },
      { label: "2024 Movies", href: "/year/2024" },
      { label: "2023 Movies", href: "/year/2023" },
      { label: "2022 Movies", href: "/year/2022" },
      { label: "2021 Movies", href: "/year/2021" },
      { label: "2020 Movies", href: "/year/2020" },
      { label: "2010 – 2019", href: "/search?decade=2010" },
      { label: "2000 – 2009", href: "/search?decade=2000" },
      { label: "90s Classics", href: "/search?decade=1990" },
    ],
  },
  { id: "tv-shows", label: "TV SHOWS", icon: "📺", href: "/tv" },
  { id: "anime", label: "ANIME", icon: "⛩️", href: "/category/anime" },
  { id: "watchlist", label: "WATCHLIST", icon: "⭐", href: "/watchlist" },
];
