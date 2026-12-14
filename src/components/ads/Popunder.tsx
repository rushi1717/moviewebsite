import Script from "next/script";
import { ADS, ADS_ENABLED } from "@/lib/ads";

/** Popunder tag: loaded once for the whole site, after the page is interactive. */
export function Popunder() {
  if (!ADS_ENABLED) return null;
  return (
    <Script
      id="ad-popunder"
      src={ADS.popunder.src}
      strategy="afterInteractive"
      data-cfasync="false"
    />
  );
}
