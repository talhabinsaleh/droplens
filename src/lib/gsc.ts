// Browser-side Search Console client. The access token comes from /api/token (our server keeps the refresh token).
import type { GscRow } from "./analyze";

export type Site = { siteUrl: string; permissionLevel: string };
export type Dimension = "query" | "page";

export class ApiError extends Error {
  constructor(message: string, public code: string, public status = 0) {
    super(message);
  }
}

let cached: { token: string; until: number } | null = null;

export async function getToken(): Promise<string> {
  if (cached && cached.until > Date.now()) return cached.token;
  const res = await fetch("/api/token", { cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) throw new ApiError(data.error || "Could not get access", data.error || "token", res.status);
  cached = { token: data.accessToken, until: Date.now() + (Number(data.expiresIn) - 60) * 1000 };
  return cached.token;
}

async function gsc<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await getToken();
  const res = await fetch(`https://www.googleapis.com/webmasters/v3/${path}`, {
    ...init,
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json", ...(init?.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data?.error?.message || `Search Console error ${res.status}`, "gsc", res.status);
  return data as T;
}

export async function listSites(): Promise<Site[]> {
  const data = await gsc<{ siteEntry?: Site[] }>("sites");
  return (data.siteEntry || [])
    .filter((s) => s.permissionLevel !== "siteUnverifiedUser")
    .sort((a, b) => a.siteUrl.localeCompare(b.siteUrl));
}

/** All rows for one period, paging past the 25,000-row limit (up to 100,000). */
export async function fetchRows(siteUrl: string, start: string, end: string, dimension: Dimension): Promise<GscRow[]> {
  const rows: GscRow[] = [];
  for (let startRow = 0; startRow < 100000; startRow += 25000) {
    const data = await gsc<{ rows?: GscRow[] }>(`sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`, {
      method: "POST",
      body: JSON.stringify({ startDate: start, endDate: end, dimensions: [dimension], rowLimit: 25000, startRow, dataState: "final" }),
    });
    const page = data.rows || [];
    rows.push(...page);
    if (page.length < 25000) break;
  }
  return rows;
}
