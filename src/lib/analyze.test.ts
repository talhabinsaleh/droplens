import { describe, expect, it } from "vitest";
import { classify, compare, periods, summarize, toCsv, type GscRow } from "./analyze";

const row = (q: string, clicks: number, impressions: number, position: number): GscRow => ({
  keys: [q],
  clicks,
  impressions,
  position,
  ctr: impressions ? clicks / impressions : 0,
});

describe("classify", () => {
  it("flags the AI Overview pattern when rank and impressions hold but clicks fall", () => {
    const r = classify({ clicks: 600, impressions: 8000, position: 3.1, ctr: 0.075 }, { clicks: 190, impressions: 8400, position: 3.0, ctr: 190 / 8400 });
    expect(r.kind).toBe("ai-overview");
    // expected = 0.075 * 8400 = 630 → lost 440
    expect(r.clicksLost).toBe(440);
  });

  it("calls it a ranking drop when position falls by more than 1", () => {
    const r = classify({ clicks: 200, impressions: 4000, position: 4, ctr: 0.05 }, { clicks: 60, impressions: 3800, position: 8.5, ctr: 0.016 });
    expect(r).toEqual({ kind: "ranking-drop", clicksLost: 140 });
  });

  it("calls it a demand drop when impressions fall but rank holds", () => {
    const r = classify({ clicks: 100, impressions: 5000, position: 2, ctr: 0.02 }, { clicks: 40, impressions: 2000, position: 2.2, ctr: 0.02 });
    expect(r.kind).toBe("demand-drop");
  });

  it("ignores small queries and small drops", () => {
    expect(classify({ clicks: 5, impressions: 100, position: 2, ctr: 0.05 }, { clicks: 0, impressions: 100, position: 2, ctr: 0 }).kind).toBe("stable");
    expect(classify({ clicks: 100, impressions: 1000, position: 2, ctr: 0.1 }, { clicks: 85, impressions: 1000, position: 2, ctr: 0.085 }).kind).toBe("stable");
  });

  it("marks gains", () => {
    expect(classify({ clicks: 10, impressions: 100, position: 5, ctr: 0.1 }, { clicks: 30, impressions: 200, position: 3, ctr: 0.15 }).kind).toBe("gain");
  });

  it("treats a query that vanished from results as a ranking drop", () => {
    expect(classify({ clicks: 50, impressions: 900, position: 4, ctr: 0.055 }, { clicks: 0, impressions: 0, position: 0, ctr: 0 }).kind).toBe("ranking-drop");
  });
});

describe("compare + summarize", () => {
  const before = [row("tooth pain at night", 600, 8000, 3.1), row("dentist open saturday", 720, 5200, 2.4), row("whitening cost", 210, 4300, 5.2)];
  const after = [row("tooth pain at night", 190, 8400, 3.0), row("dentist open saturday", 690, 5100, 2.6), row("whitening cost", 70, 2600, 7.9), row("new query", 40, 900, 6)];
  const rows = compare(before, after);

  it("joins both periods, including queries that only exist in one", () => {
    expect(rows).toHaveLength(4);
    expect(rows.find((r) => r.key === "new query")?.kind).toBe("gain");
  });

  it("sorts by clicks lost, biggest first", () => {
    expect(rows[0].key).toBe("tooth pain at night");
  });

  it("totals clicks and clicks lost by type", () => {
    const s = summarize(rows);
    expect(s.before.clicks).toBe(1530);
    expect(s.after.clicks).toBe(990);
    expect(s.byKind["ai-overview"].count).toBe(1);
    expect(s.aiOverviewLost).toBe(rows[0].clicksLost);
    expect(s.byKind["ranking-drop"].count).toBe(1);
  });
});

describe("periods", () => {
  it("builds two back-to-back windows ending 3 days ago", () => {
    const p = periods(28, new Date("2026-12-15T10:00:00Z"));
    expect(p.after).toEqual({ start: "2026-11-15", end: "2026-12-12" });
    expect(p.before).toEqual({ start: "2026-10-18", end: "2026-11-14" });
  });
});

describe("toCsv", () => {
  it("escapes commas and quotes", () => {
    const csv = toCsv(compare([row('a, "b"', 20, 100, 1)], [row('a, "b"', 5, 100, 1)]));
    expect(csv.split("\n")[1].startsWith('"a, ""b"""')).toBe(true);
  });
});
