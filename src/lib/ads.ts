/**
 * Ad network configuration. All ad units are centralised here so keys can be rotated in one place.
 *
 * Ads only render in production builds, so local development never loads (or accidentally clicks)
 * live ad units. Set NEXT_PUBLIC_ADS_ENABLED=false to switch them all off without a code change.
 */
export const ADS_ENABLED =
  process.env.NEXT_PUBLIC_ADS_ENABLED === "true" ||
  (process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_ADS_ENABLED !== "false");

export const ADS = {
  popunder: { src: "https://aarems.org/1/65652bb834883197667b0dfd2b30ae3a" },
  native: {
    src: "https://bancadeltempoidea.org/21/b3fd8d42150df90b697b6a6555a69f15",
    containerId: "container-b3fd8d42150df90b697b6a6555a69f15",
  },
  banner728: {
    key: "8d72692f3b39ec187944a43916594c94",
    width: 728,
    height: 90,
    src: "https://bancadeltempoidea.org/22/8d72692f3b39ec187944a43916594c94",
  },
  banner320: {
    key: "f9a4c0b4400c35ab6eb53de712be3211",
    width: 320,
    height: 50,
    src: "https://bancadeltempoidea.org/22/f9a4c0b4400c35ab6eb53de712be3211",
  },
} as const;
