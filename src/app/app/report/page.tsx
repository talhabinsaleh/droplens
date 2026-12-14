"use client";

import { useEffect, useState } from "react";
import { loadReport, type ReportData } from "@/lib/report";
import { compare, periods, summarize } from "@/lib/analyze";
import { demoAfter, demoBefore, demoSite } from "@/lib/demo";

function demoReport(): ReportData {
  const rows = compare(demoBefore, demoAfter);
  return {
    site: demoSite,
    dimension: "query",
    periods: periods(28),
    summary: summarize(rows),
    top: rows.filter((r) => r.kind !== "gain" && r.kind !== "stable").slice(0, 15),
    agencyName: "Your Agency",
    agencyLogo: null,
  };
}

const fmt = (n: number) => n.toLocaleString("en-US");
const pct = (a: number, b: number) => (b ? `${a - b > 0 ? "+" : ""}${Math.round(((a - b) / b) * 100)}%` : "–");
const host = (s: string) => s.replace("sc-domain:", "").replace(/^https?:\/\//, "").replace(/\/$/, "");

export default function ReportPage() {
  const [d, setD] = useState<ReportData | null | undefined>(undefined);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read saved report once on mount
    setD(new URLSearchParams(window.location.search).has("demo") && !loadReport() ? demoReport() : loadReport());
  }, []);

  if (d === undefined) return null;
  if (!d) return <p className="p-10 text-center text-muted">No report yet. Run an analysis in DropLens first, then press &quot;Client report&quot;.</p>;

  const s = d.summary;
  const ai = s.byKind["ai-overview"];
  const rank = s.byKind["ranking-drop"];
  const demand = s.byKind["demand-drop"];
  const unit = (n: number) => (d.dimension === "query" ? (n === 1 ? "search term" : "search terms") : n === 1 ? "page" : "pages");
  const was = (n: number) => (n === 1 ? "was" : "were");

  return (
    <div className="mx-auto max-w-3xl bg-white px-10 py-10 text-ink print:px-0 print:py-0">
      <div className="no-print mb-8 flex items-center justify-between rounded-xl bg-paper px-4 py-3 text-sm">
        <span>Add notes below if you like, then save as PDF.</span>
        <button onClick={() => window.print()} className="rounded-lg bg-ink px-4 py-2 font-semibold text-white">Print / Save as PDF</button>
      </div>

      <header className="flex items-start justify-between border-b-2 border-ink pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted">Search performance report</p>
          <h1 className="mt-1 font-display text-3xl font-bold">{host(d.site)}</h1>
          <p className="mt-1 text-sm text-muted">{d.periods.after.start} to {d.periods.after.end}, compared with {d.periods.before.start} to {d.periods.before.end}</p>
        </div>
        <div className="text-right">
          {/* eslint-disable-next-line @next/next/no-img-element -- user-supplied logo URL */}
          {d.agencyLogo && <img src={d.agencyLogo} alt="" className="ml-auto max-h-12 max-w-[160px] object-contain" />}
          {d.agencyName && <p className="mt-1 text-sm font-semibold">Prepared by {d.agencyName}</p>}
        </div>
      </header>

      <section className="mt-6 grid grid-cols-3 gap-4">
        <Box label="Clicks" value={fmt(s.after.clicks)} sub={`${pct(s.after.clicks, s.before.clicks)} vs before`} />
        <Box label="Impressions" value={fmt(s.after.impressions)} sub={`${pct(s.after.impressions, s.before.impressions)} vs before`} />
        <Box label="Clicks likely taken by AI Overviews" value={fmt(ai.clicksLost)} sub={`${ai.count} ${unit(ai.count)}`} red />
      </section>

      <section className="mt-8">
        <h2 className="font-display text-xl font-bold">What changed</h2>
        <ul className="mt-3 space-y-2 text-sm leading-relaxed">
          {ai.count > 0 && (
            <li>
              <b>Google&apos;s AI answers:</b> on {ai.count} {unit(ai.count)}, people still saw the site at the same position just as often, but clicked far less. That is the pattern of an AI Overview answering the question at the top of Google. Estimated loss: <b>{fmt(ai.clicksLost)} clicks</b>.
            </li>
          )}
          {rank.count > 0 && <li><b>Ranking drops:</b> {rank.count} {unit(rank.count)} moved down in Google, costing about {fmt(rank.clicksLost)} clicks. These can be won back with page updates.</li>}
          {demand.count > 0 && <li><b>Less searching:</b> {demand.count} {unit(demand.count)} {was(demand.count)} simply searched less often (seasonal or market changes), about {fmt(demand.clicksLost)} clicks.</li>}
          {ai.count + rank.count + demand.count === 0 && <li>No meaningful drops in this period.</li>}
        </ul>
      </section>

      {d.top.length > 0 && (
        <section className="mt-8">
          <h2 className="font-display text-xl font-bold">Biggest drops</h2>
          <table className="mt-3 w-full text-left text-sm">
            <thead className="border-b border-line text-xs text-muted">
              <tr><th className="py-2">{d.dimension === "query" ? "Search term" : "Page"}</th><th>Reason</th><th className="text-right">Clicks before → after</th><th className="text-right">Position</th></tr>
            </thead>
            <tbody>
              {d.top.map((r) => (
                <tr key={r.key} className="border-b border-line/70">
                  <td className="max-w-[300px] truncate py-2 pr-2">{r.key}</td>
                  <td className={r.kind === "ai-overview" ? "font-semibold text-red-600" : r.kind === "ranking-drop" ? "text-amber-700" : "text-slate-500"}>
                    {r.kind === "ai-overview" ? "AI Overview" : r.kind === "ranking-drop" ? "Ranking" : "Demand"}
                  </td>
                  <td className="text-right tabular-nums">{fmt(r.before.clicks)} → {fmt(r.after.clicks)}</td>
                  <td className="text-right tabular-nums">{r.before.position || "–"} → {r.after.position || "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <section className="mt-8">
        <h2 className="font-display text-xl font-bold">Our plan</h2>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={5}
          placeholder={"• Add short, clear answer sections so Google cites the site inside AI Overviews\n• Update the pages that lost rankings\n• Focus new content on booking and buying searches that AI answers don't cover"}
          className="no-print mt-3 w-full rounded-xl border border-line p-3 text-sm"
        />
        <div className="hidden whitespace-pre-wrap text-sm leading-relaxed print:block">
          {notes || "• Add short, clear answer sections so Google cites the site inside AI Overviews\n• Update the pages that lost rankings\n• Focus new content on booking and buying searches that AI answers don't cover"}
        </div>
      </section>

      <footer className="mt-10 border-t border-line pt-4 text-[11px] leading-relaxed text-muted">
        Data: Google Search Console. &quot;AI Overview&quot; means impressions held (80%+), average position changed by 1 or less, and clicks fell 30% or more. Search Console does not report AI Overviews directly, so these are likely causes, not certainties.
      </footer>
    </div>
  );
}

function Box({ label, value, sub, red }: { label: string; value: string; sub: string; red?: boolean }) {
  return (
    <div className={`rounded-xl p-4 ${red ? "bg-red-50" : "bg-paper"}`}>
      <p className="text-xs text-muted">{label}</p>
      <p className={`mt-1 font-display text-2xl font-bold ${red ? "text-red-600" : ""}`}>{value}</p>
      <p className="text-xs text-muted">{sub}</p>
    </div>
  );
}
