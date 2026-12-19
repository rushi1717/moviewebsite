import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { JsonLd } from "@/components/JsonLd";
import { Popunder } from "@/components/ads/Popunder";
import { NativeBanner } from "@/components/ads/NativeBanner";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { GoogleAnalytics, GoogleTagManager } from "@next/third-parties/google";
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600", "700", "800"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#050809",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  manifest: "/site.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/android-chrome-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  title: {
    default: `${SITE_NAME} – Movie Cast, Ratings, Trailers & Where to Watch in India`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "Discover trending Bollywood, South Indian and Hollywood movies with full cast, audience ratings, trailers, franchise collections and where to stream them in India.",
  // Every page without its own canonical gets a self-referencing one (query strings excluded).
  alternates: { canonical: "./" },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_IN",
  },
  twitter: { card: "summary_large_image" },
  // NEW: AdSense ownership verification.
  other: { "google-adsense-account": "ca-pub-8281656949448841" },
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: SITE_NAME,
  url: SITE_URL,
  logo: `${SITE_URL}/android-chrome-512.png`,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-IN" className="dark">
      <GoogleAnalytics gaId="G-E88S4KR4D9" />

      <head>
        {/* Opens the connection to the poster CDN before the first image is requested. */}
        <link
          rel="preconnect"
          href="https://image.tmdb.org"
          crossOrigin="anonymous"
        />
        <link rel="dns-prefetch" href="https://image.tmdb.org" />
        {/* NEW: warm up the ad host so the first ad request is not a cold connection. */}
        <link rel="preconnect" href="https://pagead2.googlesyndication.com" />
      </head>
      <body
        className={`${jakarta.className} min-h-screen flex flex-col antialiased`}
      >
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-emerald-500 focus:px-3 focus:py-2 focus:text-sm focus:font-bold focus:text-slate-950"
        >
          Skip to content
        </a>
        <JsonLd data={organizationJsonLd} />
        <Navbar />
        <main id="main" className="flex-1">
          {children}
        </main>
        <NativeBanner className="mt-10" />
        <Footer />
        <Popunder />
        {/* NEW: AdSense loader. afterInteractive keeps it off the LCP path. */}
        <Script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8281656949448841"
          crossOrigin="anonymous"
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}