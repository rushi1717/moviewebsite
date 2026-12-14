"use client";

import { useEffect, useState } from "react";
import { ADS, ADS_ENABLED } from "@/lib/ads";

/**
 * Responsive banner: 728x90 on tablets/desktops, 320x50 on phones.
 *
 * The network's tag reads a global `atOptions`, so two tags on one page would overwrite each other.
 * Each banner therefore runs inside its own iframe, loaded from our own /embed/<width> route
 * (see src/app/embed), which gives it a private global scope and lets the ad network see the
 * real site as the referrer.
 * The size is chosen once on mount (not on resize) so a window resize never reloads the ad.
 */
export function AdBanner({ className = "" }: { className?: string }) {
  const [unit, setUnit] = useState<typeof ADS.banner728 | typeof ADS.banner320 | null>(null);

  useEffect(() => {
    setUnit(window.matchMedia("(min-width: 768px)").matches ? ADS.banner728 : ADS.banner320);
  }, []);

  if (!ADS_ENABLED) return null;

  return (
    <aside
      aria-label="Advertisement"
      className={`flex flex-col items-center gap-1 ${className}`}
    >
      <span className="text-[10px] uppercase tracking-wider text-slate-500">Advertisement</span>
      {/* Space is reserved up-front so the ad loading in does not shift the page (CLS). */}
      <div className="flex min-h-[50px] w-full items-center justify-center md:min-h-[90px]">
        {unit && (
          <iframe
            title="Advertisement"
            src={`/embed/${unit.width}.html`}
            width={unit.width}
            height={unit.height}
            loading="lazy"
            scrolling="no"
            style={{ border: 0, maxWidth: "100%" }}
          />
        )}
      </div>
    </aside>
  );
}
