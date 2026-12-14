import type { Metadata } from "next";

// Per-device page with no unique public content: keep it out of search results.
export const metadata: Metadata = {
  title: "My Watchlist",
  robots: { index: false, follow: false },
};

export default function WatchlistLayout({ children }: { children: React.ReactNode }) {
  return children;
}
