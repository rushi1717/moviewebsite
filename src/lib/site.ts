export const SITE_NAME = "FlickVerse";
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://FlickVerse.example.com").replace(/\/$/, "");
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "";

if (process.env.NODE_ENV === "production" && SITE_URL.includes("example.com")) {
  console.warn("[seo] NEXT_PUBLIC_SITE_URL is not set: canonical URLs and the sitemap point to example.com");
}
