import type { Metadata } from "next";
import { Logo } from "@/components/Logo";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-12">
      <Logo dark={false} />
      <h1 className="mt-8 font-display text-4xl font-bold">Privacy</h1>
      <div className="mt-6 space-y-4 leading-relaxed text-muted">
        <p>DropLens is made by {site.by}. When you sign in with Google we receive your name, email address and profile picture, and permission to read (never change) your Search Console data.</p>
        <p>We store your name, email, your trial or plan status, your report branding, and an encrypted Google refresh token so you stay connected. Your Search Console data is fetched by your own browser when you open the app; it is not stored on our servers.</p>
        <p>We don&apos;t sell or share your data. DropLens&apos;s use of information received from Google APIs follows the Google API Services User Data Policy, including the Limited Use requirements.</p>
        <p>To delete your account and data, or to ask anything, email <a className="underline" href={`mailto:${site.email}`}>{site.email}</a>. You can also remove DropLens&apos;s access at any time at myaccount.google.com/permissions.</p>
      </div>
    </div>
  );
}
