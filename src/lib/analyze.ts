// Core DropLens logic: compare two Search Console periods and classify why clicks changed.
// Pure functions, no network, so they are unit-tested in analyze.test.ts.

export type GscRow = { keys: string[]; clicks: number; impressions: number; ctr: number; position: number };

export type Kind =
  | "ai-overview" // clicks fell, but rank and impressions held: the AI Overview pattern
  | "ranking-drop" // position got clearly worse
  | "demand-drop" // fewer people searched (impressions fell)
  | "gain" // clicks went up
  | "stable";

export type Compared = {
  key: string; // query or page
  before: { clicks: number; impressions: number; position: number; ctr: number };
  after: { clicks: number; impressions: number; position: number; ctr: number };
  clickChange: number; // after - before
  clickChangePct: number; // -1 .. +inf
  clicksLost: number; // estimated clicks lost per period because of this cause (>= 0)
  kind: Kind;
};

export type Thresholds = {
  minClicksBefore: number; // ignore tiny queries
  clickDropPct: number; // e.g. 0.3 = clicks fell 30%+
  maxPositionLoss: number; // rank may get at most this much worse to still count as "held"
  minImpressionRatio: number; // impressions after / before must be at least this to count as "held"
};

export const DEFAULTS: Thresholds = {
  minClicksBefore: 10,
  clickDropPct: 0.3,
  maxPositionLoss: 1.0,
  minImpressionRatio: 0.8,
};

const empty = { clicks: 0, impressions: 0, position: 0, ctr: 0 };

export function classify(
  before: Compared["before"],
  after: Compared["after"],
  t: Thresholds = DEFAULTS,
): { kind: Kind; clicksLost: number } {
  const diff = after.clicks - before.clicks;
  if (diff > 0) return { kind: "gain", clicksLost: 0 };
  if (before.clicks < t.minClicksBefore) return { kind: "stable", clicksLost: 0 };

  const dropPct = before.clicks > 0 ? -diff / before.clicks : 0;
  if (dropPct < t.clickDropPct) return { kind: "stable", clicksLost: 0 };

  const impRatio = before.impressions > 0 ? after.impressions / before.impressions : 0;
  // position: lower is better; 0 means "no data"
  const posLoss = after.position > 0 && before.position > 0 ? after.position - before.position : Infinity;

  if (impRatio >= t.minImpressionRatio && posLoss <= t.maxPositionLoss) {
    // People still see the result at the same rank, but click much less: CTR collapsed.
    // Clicks lost = what the old CTR would have earned on today's impressions, minus actual clicks.
    const expected = before.ctr * after.impressions;
    return { kind: "ai-overview", clicksLost: Math.max(0, Math.round(expected - after.clicks)) };
  }
  if (posLoss > t.maxPositionLoss) return { kind: "ranking-drop", clicksLost: Math.max(0, -diff) };
  return { kind: "demand-drop", clicksLost: Math.max(0, -diff) };
}

export function compare(beforeRows: GscRow[], afterRows: GscRow[], t: Thresholds = DEFAULTS): Compared[] {
  const map = new Map<string, { before: Compared["before"]; after: Compared["after"] }>();
  for (const r of beforeRows) map.set(r.keys[0], { before: pick(r), after: { ...empty } });
  for (const r of afterRows) {
    const cur = map.get(r.keys[0]);
    if (cur) cur.after = pick(r);
    else map.set(r.keys[0], { before: { ...empty }, after: pick(r) });
  }
  const out: Compared[] = [];
  for (const [key, { before, after }] of map) {
    const { kind, clicksLost } = classify(before, after, t);
    const clickChange = after.clicks - before.clicks;
    out.push({
      key,
      before,
      after,
      clickChange,
      clickChangePct: before.clicks > 0 ? clickChange / before.clicks : after.clicks > 0 ? 1 : 0,
      clicksLost,
      kind,
    });
  }
  return out.sort((a, b) => b.clicksLost - a.clicksLost || a.clickChange - b.clickChange);
}

function pick(r: GscRow) {
  return { clicks: r.clicks, impressions: r.impressions, position: round(r.position, 1), ctr: r.ctr };
}

export type Summary = {
  before: { clicks: number; impressions: number };
  after: { clicks: number; impressions: number };
  byKind: Record<Kind, { count: number; clicksLost: number }>;
  aiOverviewLost: number;
};

export function summarize(rows: Compared[]): Summary {
  const kinds: Kind[] = ["ai-overview", "ranking-drop", "demand-drop", "gain", "stable"];
  const byKind = Object.fromEntries(kinds.map((k) => [k, { count: 0, clicksLost: 0 }])) as Summary["byKind"];
  const s: Summary = { before: { clicks: 0, impressions: 0 }, after: { clicks: 0, impressions: 0 }, byKind, aiOverviewLost: 0 };
  for (const r of rows) {
    s.before.clicks += r.before.clicks;
    s.before.impressions += r.before.impressions;
    s.after.clicks += r.after.clicks;
    s.after.impressions += r.after.impressions;
    s.byKind[r.kind].count++;
    s.byKind[r.kind].clicksLost += r.clicksLost;
  }
  s.aiOverviewLost = s.byKind["ai-overview"].clicksLost;
  return s;
}

/** Two equal back-to-back periods ending `lagDays` before today (Search Console data is ~3 days late). */
export function periods(days: number, today = new Date(), lagDays = 3) {
  const end = addDays(today, -lagDays);
  const afterStart = addDays(end, -(days - 1));
  const beforeEnd = addDays(afterStart, -1);
  const beforeStart = addDays(beforeEnd, -(days - 1));
  return {
    before: { start: iso(beforeStart), end: iso(beforeEnd) },
    after: { start: iso(afterStart), end: iso(end) },
  };
}

export function toCsv(rows: Compared[], label = "query"): string {
  const head = [label, "type", "clicks_before", "clicks_after", "click_change_pct", "impressions_before", "impressions_after", "position_before", "position_after", "clicks_lost"];
  const esc = (v: string | number) => (typeof v === "string" && /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : String(v));
  const lines = rows.map((r) =>
    [r.key, r.kind, r.before.clicks, r.after.clicks, Math.round(r.clickChangePct * 100) + "%", r.before.impressions, r.after.impressions, r.before.position, r.after.position, r.clicksLost]
      .map(esc)
      .join(","),
  );
  return [head.join(","), ...lines].join("\n");
}

const addDays = (d: Date, n: number) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + n));
const iso = (d: Date) => d.toISOString().slice(0, 10);
const round = (n: number, p: number) => Math.round(n * 10 ** p) / 10 ** p;
