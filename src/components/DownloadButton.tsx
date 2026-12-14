import Link from "next/link";

/**
 * "Download" call-to-action. Links to the movie's /download page, which lists the
 * official, legal ways to download it (OTT offline downloads, digital purchase/rental).
 * Server component: it is a plain crawlable <a href>, so Google can follow it.
 */
export function DownloadButton({
  slug,
  title,
  variant = "secondary",
  className = "",
}: {
  slug: string;
  title: string;
  variant?: "primary" | "secondary";
  className?: string;
}) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-xl font-bold text-sm transition";
  const look =
    variant === "primary"
      ? "px-6 py-3 bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 shadow-[0_0_25px_rgba(16,185,129,0.3)] hover:opacity-95"
      : "px-6 py-3 bg-[#0b1618] border border-emerald-400/50 text-emerald-200 hover:bg-emerald-500/10";
  return (
    <Link prefetch={false}
      href={`/download/${slug}`}
      title={`Download ${title}`}
      aria-label={`Download ${title}`}
      className={`${base} ${look} ${className}`}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 21h16" />
      </svg>
      Download &amp; 4K Specs
    </Link>
  );
}
