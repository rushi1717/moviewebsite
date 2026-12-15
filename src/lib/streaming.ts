// Indicative India pricing and platform capability data.
// Prices and caps change often — the page labels them "from" and dated.
export interface PlatformProfile {
  fromPrice: string | null;
  maxQuality: "4K" | "1080p" | "720p" | "480p";
  offline: "yes" | "paid-only" | "limited" | "no";
  screens: number;
  note?: string;
}

export const PLATFORMS: Record<number, PlatformProfile> = {
  8: {
    fromPrice: "₹149/month",
    maxQuality: "4K",
    offline: "paid-only",
    screens: 4,
    note: "Downloads on mobile/basic tiers are capped at 480p.",
  },
  119: {
    fromPrice: "₹299/month",
    maxQuality: "4K",
    offline: "yes",
    screens: 3,
  },
  122: {
    fromPrice: "₹149/month",
    maxQuality: "4K",
    offline: "limited",
    screens: 2,
    note: "Offline downloads not offered on the mobile-only plan.",
  },
  232: {
    fromPrice: "₹299/month",
    maxQuality: "1080p",
    offline: "paid-only",
    screens: 2,
  },
  237: {
    fromPrice: "₹299/month",
    maxQuality: "1080p",
    offline: "paid-only",
    screens: 2,
  },
  532: {
    fromPrice: "₹149/month",
    maxQuality: "1080p",
    offline: "paid-only",
    screens: 2,
  },
  309: {
    fromPrice: "₹50/month",
    maxQuality: "720p",
    offline: "no",
    screens: 1,
  },
  220: {
    fromPrice: "Free",
    maxQuality: "1080p",
    offline: "paid-only",
    screens: 1,
  },
  515: { fromPrice: "Free", maxQuality: "720p", offline: "no", screens: 1 },
  192: {
    fromPrice: "₹100–₹250 per rental",
    maxQuality: "1080p",
    offline: "yes",
    screens: 1,
    note: "Rentals stay watchable for 48 hours once started.",
  },
  2: {
    fromPrice: "₹99–₹299 per rental",
    maxQuality: "4K",
    offline: "yes",
    screens: 1,
  },
  3: {
    fromPrice: "₹100–₹250 per rental",
    maxQuality: "1080p",
    offline: "yes",
    screens: 1,
  },
};

const GENERIC: PlatformProfile = {
  fromPrice: null,
  maxQuality: "1080p",
  offline: "no",
  screens: 1,
};

export function profileFor(providerId: number): PlatformProfile {
  return PLATFORMS[providerId] ?? GENERIC;
}

/** Rough mobile data for a full watch at a given quality tier. */
export function dataUsageGb(
  runtimeMinutes: number,
  quality: PlatformProfile["maxQuality"],
): number {
  const gbPerHour = { "480p": 0.7, "720p": 1.5, "1080p": 3, "4K": 7 }[quality];
  return Math.round((runtimeMinutes / 60) * gbPerHour * 10) / 10;
}

export function watchTime(runtimeMinutes: number): string {
  const h = Math.floor(runtimeMinutes / 60);
  const m = runtimeMinutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}
