"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/site";

const SUBJECTS = ["General Feedback", "Movie / OTT Metadata Update", "DMCA / Copyright Notice", "Partnership / Advertising"];

export default function ContactPage() {
  const [opened, setOpened] = useState(false);

  /**
   * The previous form only called setSubmitted(true) and discarded everything: visitors were told
   * "Message received" but nothing was sent. Without a mail-sending backend, the honest option is to
   * open the visitor's mail app with the message pre-filled. Replace with an API route + provider
   * (Resend, SES, ...) if you want in-page sending.
   */
  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!CONTACT_EMAIL) return;
    const data = new FormData(e.currentTarget);
    // Strip CR/LF so a crafted value cannot inject extra mail headers into the mailto: URL.
    const oneLine = (v: FormDataEntryValue | null) => String(v ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, 200);
    const name = oneLine(data.get("name"));
    const email = oneLine(data.get("email"));
    const subject = oneLine(data.get("subject"));
    const message = String(data.get("message") ?? "").slice(0, 3000);

    const body = `${message}\n\n—\n${name} <${email}>`;
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`[FlickVerse] ${subject}`)}&body=${encodeURIComponent(body)}`;
    setOpened(true);
  };

  const input =
    "w-full rounded-xl bg-[#050809] border border-emerald-500/25 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400";
  const label = "block text-xs font-bold text-slate-300";

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="border-b border-emerald-500/20 pb-4 space-y-1.5">
        <span className="inline-block rounded-full bg-emerald-500/15 border border-emerald-400/35 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
          Get in Touch
        </span>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">Contact Us</h1>
        <p className="text-xs sm:text-sm text-slate-400">
          Have feedback, a catalogue correction or a rights inquiry? Send us a message below
          {CONTACT_EMAIL ? (
            <>
              {" "}or email{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className="text-emerald-300 hover:underline">
                {CONTACT_EMAIL}
              </a>
              .
            </>
          ) : (
            "."
          )}
        </p>
      </div>

      {!CONTACT_EMAIL ? (
        <div className="rounded-2xl bg-[#091214] border border-amber-500/30 p-6 text-sm text-slate-300">
          Contact details are not configured yet. Set <code className="text-amber-300">NEXT_PUBLIC_CONTACT_EMAIL</code> in your environment.
        </div>
      ) : opened ? (
        <div className="rounded-2xl bg-[#091214] border border-emerald-500/30 p-6 space-y-3">
          <p className="text-sm sm:text-base font-bold text-emerald-300">Your email app should have opened</p>
          <p className="text-xs sm:text-sm text-slate-300">
            Press send there to deliver your message. If nothing opened, write to{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="text-emerald-300 hover:underline">{CONTACT_EMAIL}</a> directly.
          </p>
          <Link prefetch={false} href="/" className="inline-block rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2 text-xs font-extrabold text-slate-950">
            Back to Home
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="rounded-2xl bg-[#091214] border border-emerald-500/20 p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="c-name" className={label}>Your Name</label>
              <input id="c-name" name="name" type="text" required maxLength={100} autoComplete="name" placeholder="Enter your name" className={input} />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="c-email" className={label}>Email Address</label>
              <input id="c-email" name="email" type="email" required maxLength={200} autoComplete="email" placeholder="you@example.com" className={input} />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="c-subject" className={label}>Subject</label>
            <select id="c-subject" name="subject" defaultValue={SUBJECTS[0]} className={input}>
              {SUBJECTS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="c-message" className={label}>Message</label>
            <textarea id="c-message" name="message" rows={5} required maxLength={3000} placeholder="Write your message here..." className={input} />
          </div>

          <button
            type="submit"
            className="rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-5 py-2.5 text-xs sm:text-sm font-extrabold text-slate-950 hover:opacity-95 transition cursor-pointer"
          >
            Open in Email App
          </button>
        </form>
      )}
    </div>
  );
}
