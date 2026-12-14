import Link from "next/link";
import { site } from "@/lib/site";
import { SignInError } from "@/components/SignInError";
import { Logo } from "@/components/Logo";

const steps = [
  ["Sign in with Google", "Read-only access to Search Console. DropLens can't change anything in your account."],
  ["Pick a site", "Any property you can see in Search Console: your own or your clients'."],
  ["See what dropped and why", "Every query is sorted into AI Overview pattern, ranking drop or less demand, with clicks lost."],
  ["Send the client report", "A branded one-page report with your agency name and logo. Print to PDF and send."],
];

export default function Home() {
  return (
    <div className="grid-dots min-h-screen bg-ink text-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <a href={site.productUrl} className="text-sm text-white/60 hover:text-white">by {site.by}</a>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-20 pt-10 md:pt-16">
        <div className="max-w-3xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1 text-xs text-white/70">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" /> {site.trialDays}-day free trial · then {site.price}
          </p>
          <h1 className="mt-5 font-display text-5xl font-extrabold leading-[1.03] md:text-6xl">
            Find the keywords Google&apos;s <span className="text-brand">AI Overviews</span> took.
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/70">
            Traffic fell but rankings didn&apos;t? DropLens compares two periods in Search Console, flags every query where clicks collapsed while rank and impressions held, and turns it into a report your client understands.
          </p>
          <SignInError />
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="/api/auth/google" className="inline-flex items-center gap-3 rounded-full bg-white px-6 py-3 font-semibold text-ink transition hover:bg-white/90">
              <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
              Sign in with Google
            </a>
            <Link href="/app?demo=1" className="rounded-full border border-white/20 px-6 py-3 font-semibold transition hover:bg-white/10">Try the demo</Link>
          </div>
          <p className="mt-3 text-sm text-white/45">No card needed. Free for {site.trialDays} days.</p>
        </div>

        <ol className="mt-20 grid gap-4 md:grid-cols-4">
          {steps.map(([t, b], i) => (
            <li key={t} className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
              <span className="font-display text-3xl font-bold text-brand">0{i + 1}</span>
              <p className="mt-3 font-display text-lg font-bold">{t}</p>
              <p className="mt-2 text-sm leading-relaxed text-white/60">{b}</p>
            </li>
          ))}
        </ol>

        <div className="mt-16 rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-sm leading-relaxed text-white/60">
          <p className="font-semibold text-white">How DropLens decides it&apos;s the AI Overview pattern</p>
          <p className="mt-2">
            Search Console doesn&apos;t say which searches show an AI Overview. DropLens uses the signal it leaves behind: for the same query, impressions stay about the same (≥80%), average position doesn&apos;t get worse by more than 1, yet clicks fall by 30% or more. That combination usually means an answer at the top of Google is taking the click. DropLens calls it a likely AI Overview drop, never a certainty.
          </p>
        </div>
      </main>

      <footer className="border-t border-white/10 py-6 text-center text-xs text-white/40">
        © 2026 {site.by} · <Link href="/privacy" className="hover:text-white">Privacy</Link> · <a href={`mailto:${site.email}`} className="hover:text-white">Contact</a>
      </footer>
    </div>
  );
}
