import type { Metadata } from "next";
import Link from "next/link";
import { buildPageMetadata } from "@/lib/seo";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/site";

// CHANGED: static legal copy, no runtime render.
export const dynamic = "force-static";

export const metadata: Metadata = buildPageMetadata({
  title: "Disclaimer & DMCA Notice",
  description: "FlickVerse does not host video files. How rights holders can report a catalogue entry for review.",
  path: "/dmca",
});

export default function DmcaPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-emerald-500/20 pb-4 space-y-1.5">
        <span className="inline-block rounded-full bg-emerald-500/15 border border-emerald-400/35 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
          Legal &amp; Notice
        </span>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">Disclaimer &amp; DMCA Notice</h1>
      </div>

      <div className="space-y-6 text-sm text-slate-300 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-white">What {SITE_NAME} is</h2>
          <p>
            {SITE_NAME} is an information service. It lists movie and series metadata, ratings and the official platforms
            where titles can be watched, rented or bought. We do not host, upload, stream or store copyrighted video files,
            and we do not link to unauthorised copies. Posters, ratings and metadata are shown for information and discovery.
          </p>
          <p>Streaming availability comes from third-party data and can be out of date. Please confirm on the platform itself.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-white">Reporting a copyright concern</h2>
          <p>
            If you are a rights holder (or their authorised agent) and believe something on this site infringes your rights,
            send a notice
            {CONTACT_EMAIL ? (
              <>
                {" "}to <a href={`mailto:${CONTACT_EMAIL}`} className="text-emerald-300 hover:underline">{CONTACT_EMAIL}</a>
              </>
            ) : (
              <>
                {" "}through the <Link prefetch={false} href="/contact" className="text-emerald-300 hover:underline">contact page</Link> (choose “DMCA / Copyright Notice”)
              </>
            )}{" "}
            that includes:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>The work you say has been infringed.</li>
            <li>The exact URL(s) on this site you want reviewed.</li>
            <li>Your name, organisation and contact details.</li>
            <li>A statement that you have a good-faith belief the use is not authorised by the rights holder, its agent or the law.</li>
            <li>A statement, made in good faith, that the information in your notice is accurate and that you are authorised to act for the rights holder.</li>
          </ul>
          <p>We review valid notices promptly and remove or correct entries where appropriate.</p>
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