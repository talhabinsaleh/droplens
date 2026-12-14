"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { compare, periods, summarize, toCsv, type Compared, type Kind } from "@/lib/analyze";
import { ApiError, fetchRows, listSites, type Dimension, type Site } from "@/lib/gsc";
import { demoAfter, demoBefore, demoSite } from "@/lib/demo";
import { site as brand, waLink } from "@/lib/site";
import { Logo } from "@/components/Logo";
import { saveReport } from "@/lib/report";

type Me = {
  signedIn: boolean;
  user?: { email: string; name: string | null; picture: string | null; agencyName: string | null; agencyLogo: string | null };
  access?: { allowed: boolean; status: "trial" | "active" | "expired" | "disabled"; daysLeft: number | null };
};

type Result = { site: string; dimension: Dimension; days: number; p: ReturnType<typeof periods>; rows: Compared[] };

const KIND: Record<Kind, { label: string; color: string; bg: string; text: string }> = {
  "ai-overview": { label: "AI Overview pattern", color: "#ef4444", bg: "bg-red-50", text: "text-red-700" },
  "ranking-drop": { label: "Ranking drop", color: "#f59e0b", bg: "bg-amber-50", text: "text-amber-700" },
  "demand-drop": { label: "Less demand", color: "#64748b", bg: "bg-slate-50", text: "text-slate-600" },
  gain: { label: "Gain", color: "#16a34a", bg: "bg-emerald-50", text: "text-emerald-700" },
  stable: { label: "Stable", color: "#94a3b8", bg: "", text: "text-slate-500" },
};
const FILTERS: { id: Kind | "drops" | "all"; label: string }[] = [
  { id: "ai-overview", label: "AI Overview pattern" },
  { id: "ranking-drop", label: "Ranking drops" },
  { id: "demand-drop", label: "Less demand" },
  { id: "drops", label: "All drops" },
  { id: "gain", label: "Gains" },
  { id: "all", label: "Everything" },
];

const fmt = (n: number) => n.toLocaleString("en-US");
const pct = (n: number) => `${n > 0 ? "+" : ""}${Math.round(n * 100)}%`;

export default function AppPage() {
  const router = useRouter();
  const [demo, setDemo] = useState(false);
  const [me, setMe] = useState<Me | null>(null);
  const [sites, setSites] = useState<Site[] | null>(null);
  const [siteUrl, setSiteUrl] = useState("");
  const [days, setDays] = useState(28);
  const [dimension, setDimension] = useState<Dimension>("query");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [filter, setFilter] = useState<Kind | "drops" | "all">("ai-overview");
  const [search, setSearch] = useState("");
  const [showSettings, setShowSettings] = useState(false);

  function handle(e: unknown) {
    if (e instanceof ApiError && e.code === "reconnect") return void window.location.assign(`${window.location.origin}/api/auth/google`);
    if (e instanceof ApiError && e.code === "locked") return void setMe((m) => (m ? { ...m, access: { allowed: false, status: "expired", daysLeft: 0 } } : m));
    setError(e instanceof Error ? e.message : "Something went wrong.");
  }

  // boot: demo mode or real account
  useEffect(() => {
    const isDemo = new URLSearchParams(window.location.search).has("demo");
    if (isDemo) {
      /* eslint-disable react-hooks/set-state-in-effect -- read once from the URL on mount */
      setDemo(true);
      setMe({ signedIn: true, user: { email: "demo@droplens.app", name: "Demo agency", picture: null, agencyName: "Your Agency", agencyLogo: null }, access: { allowed: true, status: "trial", daysLeft: 7 } });
      setSites([{ siteUrl: demoSite, permissionLevel: "siteOwner" }]);
      setSiteUrl(demoSite);
      setResult({ site: demoSite, dimension: "query", days: 28, p: periods(28), rows: compare(demoBefore, demoAfter) });
      /* eslint-enable react-hooks/set-state-in-effect */
      return;
    }
    (async () => {
      try {
        const m: Me = await fetch("/api/me", { cache: "no-store" }).then((r) => r.json());
        if (!m.signedIn) return router.replace("/");
        setMe(m);
        if (!m.access?.allowed) return;
        const list = await listSites();
        setSites(list);
        if (list.length) setSiteUrl(list[0].siteUrl);
      } catch (e) {
        if (e instanceof ApiError && e.code === "reconnect") return window.location.assign(`${window.location.origin}/api/auth/google`);
        setError(e instanceof Error && e.message ? e.message : "Could not reach DropLens. Please refresh.");
      }
    })();
  }, [router]);

  async function run() {
    setBusy(true);
    setError("");
    try {
      const p = periods(days);
      const [before, after] = demo
        ? [demoBefore, demoAfter]
        : await Promise.all([fetchRows(siteUrl, p.before.start, p.before.end, dimension), fetchRows(siteUrl, p.after.start, p.after.end, dimension)]);
      setResult({ site: siteUrl, dimension, days, p, rows: compare(before, after) });
      setFilter("ai-overview");
    } catch (e) {
      handle(e);
    } finally {
      setBusy(false);
    }
  }

  const summary = useMemo(() => (result ? summarize(result.rows) : null), [result]);
  const visible = useMemo(() => {
    if (!result) return [];
    const q = search.trim().toLowerCase();
    return result.rows
      .filter((r) => (filter === "all" ? true : filter === "drops" ? ["ai-overview", "ranking-drop", "demand-drop"].includes(r.kind) : r.kind === filter))
      .filter((r) => !q || r.key.toLowerCase().includes(q))
      .slice(0, 500);
  }, [result, filter, search]);

  function downloadCsv() {
    if (!result) return;
    const blob = new Blob([toCsv(result.rows, result.dimension)], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `droplens-${new URL(result.site.replace("sc-domain:", "https://")).hostname}-${result.p.after.end}.csv`;
    a.click();
  }

  function openReport() {
    if (!result || !summary || !me?.user) return;
    saveReport({
      site: result.site,
      dimension: result.dimension,
      periods: result.p,
      summary,
      top: result.rows.filter((r) => r.kind !== "gain" && r.kind !== "stable").slice(0, 15),
      agencyName: me.user.agencyName,
      agencyLogo: me.user.agencyLogo,
    });
    window.open(`/app/report${demo ? "?demo=1" : ""}`, "_blank");
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/");
  }

  /* ---------------- render ---------------- */
  if (!me) return <Shell><Loading text="Loading your account…" /></Shell>;

  if (!me.access?.allowed) return <Shell me={me} onLogout={logout}><Locked status={me.access?.status} email={me.user?.email} /></Shell>;

  return (
    <Shell me={me} demo={demo} onLogout={logout} onSettings={() => setShowSettings(true)}>
      {demo && (
        <div className="mb-6 rounded-xl bg-brand/10 px-4 py-3 text-sm text-ink">
          <b>Demo mode</b> with a made-up dental clinic. <a href="/api/auth/google" className="font-semibold text-brand underline">Sign in with Google</a> to run it on your own sites.
        </div>
      )}
      {me.access.status === "trial" && !demo && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3 text-sm">
          <span>Free trial: <b>{me.access.daysLeft} day{me.access.daysLeft === 1 ? "" : "s"} left</b>. Then {brand.price}.</span>
          <a href={waLink(`Hi, I'd like to buy DropLens for ${me.user?.email}`)} className="font-semibold text-brand">Upgrade now →</a>
        </div>
      )}

      {/* controls */}
      <div className="rounded-2xl border border-line bg-white p-5">
        {sites && sites.length === 0 ? (
          <p className="text-sm text-muted">This Google account has no Search Console properties. Sign in with the account that has access to your sites, or ask the site owner to add you as a user in Search Console.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-[1fr_auto_auto_auto] md:items-end">
            <label className="grid gap-1.5 text-sm font-medium">
              Site
              <select value={siteUrl} onChange={(e) => setSiteUrl(e.target.value)} disabled={!sites} className="rounded-xl border border-line bg-white px-3 py-2.5 text-sm">
                {!sites && <option>Loading sites…</option>}
                {sites?.map((s) => <option key={s.siteUrl} value={s.siteUrl}>{s.siteUrl.replace("sc-domain:", "Domain: ")}</option>)}
              </select>
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Compare
              <select value={days} onChange={(e) => setDays(Number(e.target.value))} className="rounded-xl border border-line bg-white px-3 py-2.5 text-sm">
                <option value={7}>Last 7 days vs previous 7</option>
                <option value={28}>Last 28 days vs previous 28</option>
                <option value={90}>Last 3 months vs previous 3</option>
              </select>
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              By
              <select value={dimension} onChange={(e) => setDimension(e.target.value as Dimension)} className="rounded-xl border border-line bg-white px-3 py-2.5 text-sm">
                <option value="query">Search query</option>
                <option value="page">Page</option>
              </select>
            </label>
            <button onClick={run} disabled={busy || !siteUrl} className="rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-50">
              {busy ? "Analysing…" : "Find drops"}
            </button>
          </div>
        )}
        {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      </div>

      {busy && <Loading text="Reading Search Console for both periods…" />}

      {result && summary && !busy && (
        <>
          <p className="mt-6 text-sm text-muted">
            {result.p.after.start} → {result.p.after.end} compared with {result.p.before.start} → {result.p.before.end}
          </p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Clicks" value={fmt(summary.after.clicks)} change={summary.before.clicks ? (summary.after.clicks - summary.before.clicks) / summary.before.clicks : 0} />
            <Stat label="Impressions" value={fmt(summary.after.impressions)} change={summary.before.impressions ? (summary.after.impressions - summary.before.impressions) / summary.before.impressions : 0} />
            <div className="rounded-2xl bg-red-500 p-5 text-white">
              <p className="text-sm text-white/80">Likely lost to AI Overviews</p>
              <p className="mt-1 font-display text-3xl font-bold">{fmt(summary.aiOverviewLost)} clicks</p>
              <p className="mt-1 text-xs text-white/80">{summary.byKind["ai-overview"].count} {result.dimension === "query" ? "queries" : "pages"} show the pattern</p>
            </div>
            <div className="rounded-2xl border border-line bg-white p-5">
              <p className="text-sm text-muted">Other drops</p>
              <p className="mt-1 text-sm"><b>{summary.byKind["ranking-drop"].count}</b> ranking drops · {fmt(summary.byKind["ranking-drop"].clicksLost)} clicks</p>
              <p className="mt-1 text-sm"><b>{summary.byKind["demand-drop"].count}</b> less demand · {fmt(summary.byKind["demand-drop"].clicksLost)} clicks</p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {FILTERS.map((f) => (
                <button key={f.id} onClick={() => setFilter(f.id)} className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${filter === f.id ? "bg-ink text-white" : "bg-white text-muted ring-1 ring-line hover:text-ink"}`}>
                  {f.label}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter…" className="w-40 rounded-xl border border-line bg-white px-3 py-2 text-sm" />
              <button onClick={downloadCsv} className="rounded-xl border border-line bg-white px-3.5 py-2 text-sm font-semibold hover:border-ink">CSV</button>
              <button onClick={openReport} className="rounded-xl bg-ink px-3.5 py-2 text-sm font-semibold text-white">Client report</button>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-paper text-xs text-muted">
                <tr>
                  <th className="p-3">{result.dimension === "query" ? "Query" : "Page"}</th>
                  <th>Type</th>
                  <th className="text-right">Clicks</th>
                  <th className="text-right">Impressions</th>
                  <th className="text-right">Position</th>
                  <th className="pr-3 text-right">Clicks lost</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => {
                  const k = KIND[r.kind];
                  return (
                    <tr key={r.key} className={`border-t border-line ${k.bg}`}>
                      <td className="max-w-[340px] truncate p-3 font-medium" title={r.key}>{r.key}</td>
                      <td><span className={`text-xs font-semibold ${k.text}`}>{k.label}</span></td>
                      <td className="text-right tabular-nums">{fmt(r.before.clicks)} → <b>{fmt(r.after.clicks)}</b> <span className={r.clickChange < 0 ? "text-red-600" : "text-emerald-600"}>{pct(r.clickChangePct)}</span></td>
                      <td className="text-right tabular-nums">{fmt(r.before.impressions)} → {fmt(r.after.impressions)}</td>
                      <td className="text-right tabular-nums">{r.before.position || "–"} → {r.after.position || "–"}</td>
                      <td className="pr-3 text-right font-semibold tabular-nums">{r.clicksLost ? fmt(r.clicksLost) : ""}</td>
                    </tr>
                  );
                })}
                {visible.length === 0 && (
                  <tr><td colSpan={6} className="p-8 text-center text-muted">Nothing in this group. Try another tab.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted">
            AI Overview pattern = impressions held (≥80%), position no worse than +1, clicks down 30%+ (queries with 10+ clicks before). Search Console can&apos;t confirm an AI Overview, so treat it as likely, not certain.
          </p>
        </>
      )}

      {!result && !busy && sites && sites.length > 0 && (
        <div className="mt-10 rounded-2xl border border-dashed border-line p-10 text-center text-muted">Choose a site and press <b>Find drops</b>.</div>
      )}

      {showSettings && me.user && <Settings demo={demo} user={me.user} onClose={(u) => { setShowSettings(false); if (u) setMe({ ...me, user: { ...me.user!, ...u } }); }} />}
    </Shell>
  );
}

/* ---------------- pieces ---------------- */
function Shell({ children, me, demo, onLogout, onSettings }: { children: React.ReactNode; me?: Me; demo?: boolean; onLogout?: () => void; onSettings?: () => void }) {
  return (
    <div className="min-h-screen">
      <header className="bg-ink">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Logo />
          {me?.user && (
            <div className="flex items-center gap-4 text-sm text-white/70">
              {onSettings && <button onClick={onSettings} className="hover:text-white">Report branding</button>}
              <span className="hidden sm:inline">{me.user.email}</span>
              {demo ? <Link href="/" className="hover:text-white">Exit demo</Link> : <button onClick={onLogout} className="hover:text-white">Sign out</button>}
            </div>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-8">{children}</main>
    </div>
  );
}

function Loading({ text }: { text: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-muted">
      <span className="spin h-5 w-5 rounded-full border-2 border-brand border-t-transparent" /> {text}
    </div>
  );
}

function Stat({ label, value, change }: { label: string; value: string; change: number }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 font-display text-3xl font-bold">{value}</p>
      <p className={`mt-1 text-sm font-semibold ${change < 0 ? "text-red-600" : "text-emerald-600"}`}>{pct(change)} vs previous</p>
    </div>
  );
}

function Locked({ status, email }: { status?: string; email?: string }) {
  const msg = `Hi, I'd like to buy DropLens (${brand.price}) for ${email}`;
  return (
    <div className="mx-auto max-w-xl rounded-3xl border border-line bg-white p-8 text-center">
      <p className="font-display text-3xl font-bold">{status === "disabled" ? "Your account is paused" : "Your free trial has ended"}</p>
      <p className="mt-3 text-muted">
        Keep finding AI Overview drops and sending client reports for <b className="text-ink">{brand.price}</b>. Message me and I&apos;ll activate your account the same day.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <a href={waLink(msg)} className="rounded-full bg-[#25d366] px-6 py-3 font-semibold text-white">WhatsApp</a>
        <a href={`mailto:${brand.email}?subject=${encodeURIComponent("DropLens upgrade")}&body=${encodeURIComponent(msg)}`} className="rounded-full border border-line px-6 py-3 font-semibold">Email</a>
      </div>
      <p className="mt-4 text-xs text-muted">Signed in as {email}</p>
    </div>
  );
}

function Settings({ demo, user, onClose }: { demo: boolean; user: NonNullable<Me["user"]>; onClose: (u?: { agencyName: string | null; agencyLogo: string | null }) => void }) {
  const [name, setName] = useState(user.agencyName ?? "");
  const [logo, setLogo] = useState(user.agencyLogo ?? "");
  const [saving, setSaving] = useState(false);
  async function save() {
    setSaving(true);
    if (!demo) await fetch("/api/settings", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ agencyName: name, agencyLogo: logo }) });
    onClose({ agencyName: name || null, agencyLogo: logo.startsWith("https://") ? logo : null });
  }
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={() => onClose()}>
      <div className="w-full max-w-md rounded-2xl bg-white p-6" onClick={(e) => e.stopPropagation()}>
        <p className="font-display text-xl font-bold">Report branding</p>
        <p className="mt-1 text-sm text-muted">Shown at the top of every client report.</p>
        <label className="mt-4 grid gap-1.5 text-sm font-medium">Agency name<input value={name} onChange={(e) => setName(e.target.value)} className="rounded-xl border border-line px-3 py-2.5" placeholder="Your Agency" /></label>
        <label className="mt-3 grid gap-1.5 text-sm font-medium">Logo URL <span className="font-normal text-muted">(https link to a PNG or SVG)</span><input value={logo} onChange={(e) => setLogo(e.target.value)} className="rounded-xl border border-line px-3 py-2.5" placeholder="https://…/logo.png" /></label>
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={() => onClose()} className="rounded-xl px-4 py-2 text-sm">Cancel</button>
          <button onClick={save} disabled={saving} className="rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-white">{saving ? "Saving…" : "Save"}</button>
        </div>
      </div>
    </div>
  );
}
