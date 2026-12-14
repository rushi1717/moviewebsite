"use client";

import { useEffect, useRef } from "react";
import { ADS, ADS_ENABLED } from "@/lib/ads";

/**
 * Native banner. The network script looks the container up by id when it runs, so it is injected
 * on mount (and removed on unmount) rather than loaded once globally; that way it runs again after
 * every client-side navigation instead of only on the first page view.
 */
export function NativeBanner({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ADS_ENABLED || !ref.current) return;
    const host = ref.current;
    const script = document.createElement("script");
    script.async = true;
    script.src = ADS.native.src;
    script.setAttribute("data-cfasync", "false");
    script.setAttribute("fetchpriority", "high");
    host.appendChild(script);
    return () => {
      script.remove();
      host.querySelector(`#${ADS.native.containerId}`)?.replaceChildren();
    };
  }, []);

  if (!ADS_ENABLED) return null;

  return (
    <aside
      aria-label="Sponsored"
      className={`mx-auto w-full max-w-7xl px-4 sm:px-6 ${className}`}
    >
      <span className="mb-1 block text-[10px] uppercase tracking-wider text-slate-500">Sponsored</span>
      <div ref={ref}>
        <div id={ADS.native.containerId} />
      </div>
    </aside>
  );
}
