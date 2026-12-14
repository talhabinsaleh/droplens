import Link from "next/link";

export function Logo({ dark = true }: { dark?: boolean }) {
  return (
    <Link href="/" className={`flex items-center gap-2 font-display text-lg font-bold ${dark ? "text-white" : "text-ink"}`}>
      <span className="grid h-7 w-7 place-items-center rounded-md bg-brand text-white">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 5 5" /></svg>
      </span>
      DropLens
    </Link>
  );
}
