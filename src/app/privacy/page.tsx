import type { Metadata } from "next";
import Link from "next/link";
import { buildPageMetadata } from "@/lib/seo";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/site";

// CHANGED: static legal copy, no runtime render.
export const dynamic = "force-static";

export const metadata: Metadata = buildPageMetadata({
  title: "Privacy Policy",
  description: "How FlickVerse handles your data: no accounts, a device-only watchlist, and limited third-party requests.",
  path: "/privacy",
});

const UPDATED = "2 December 2026";

export default function PrivacyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-emerald-500/20 pb-4 space-y-1.5">
        <span className="inline-block rounded-full bg-emerald-500/15 border border-emerald-400/35 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
          Privacy
        </span>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">Privacy Policy</h1>
        <p className="text-xs text-slate-500">Last updated: {UPDATED}</p>
      </div>

      <div className="space-y-6 text-sm text-slate-300 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-white">The short version</h2>
          <p>
            {SITE_NAME} does not ask you to create an account and does not ask for personal information to browse movies,
            web series or streaming availability.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-white">What is stored on your device</h2>
          <p>
            If you use “Add to Watchlist”, the titles you save are kept in your browser’s <code className="text-emerald-300">localStorage</code>.
            They never leave your device, and you can remove them from the Watchlist page or by clearing your browser data.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-white">What our servers see</h2>
          <p>
            Like any website, our hosting provider receives technical information with each request, such as your IP address,
            browser type and the page requested. This is used to deliver the site, keep it secure and diagnose errors.
            Search terms you type are sent to our server and forwarded to TMDB to fetch results; we do not link them to you.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-white">Third parties</h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong className="text-slate-100">TMDB:</strong> movie data comes from TMDB, and posters and photos load directly from
              TMDB’s image servers, which means TMDB can see your IP address when images load.
            </li>
            <li>
              <strong className="text-slate-100">YouTube:</strong> trailers load only after you press play, using YouTube’s
              privacy-enhanced domain (youtube-nocookie.com). Before that, only a thumbnail is fetched from YouTube’s image servers.
            </li>
            <li>
              <strong className="text-slate-100">Streaming links:</strong> links to streaming platforms open those services’ own sites,
              which have their own privacy policies.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-white">Contact form</h2>
          <p>
            The contact form opens your own email app with your message pre-filled. We only receive what you choose to send.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-white">Children</h2>
          <p>
            {SITE_NAME} is a general-audience movie guide and is not directed at children under 13. We do not knowingly collect
            personal information from children.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-white">Your rights and contact</h2>
          <p>
            Because we hold no account data, there is usually nothing to access or delete beyond what is on your own device.
            For any privacy question{CONTACT_EMAIL ? (
              <>
                , write to{" "}
                <a href={`mailto:${CONTACT_EMAIL}`} className="text-emerald-300 hover:underline">{CONTACT_EMAIL}</a>
              </>
            ) : (
              <>
                , use the <Link prefetch={false} href="/contact" className="text-emerald-300 hover:underline">contact page</Link>
              </>
            )}
            . We may update this policy; the date above shows the latest revision.
          </p>
        </section>
      </div>

      <div className="pt-2">
        <Link prefetch={false} href="/" className="inline-block rounded-xl bg-[#0b1618] border border-emerald-500/25 px-4 py-2.5 text-xs font-bold text-emerald-300 hover:border-emerald-400 transition">
          ← Return to Home
        </Link>
      </div>
    </div>
  );
}