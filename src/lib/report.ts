import type { Compared, Summary } from "./analyze";
import type { Dimension } from "./gsc";

export type ReportData = {
  site: string;
  dimension: Dimension;
  periods: { before: { start: string; end: string }; after: { start: string; end: string } };
  summary: Summary;
  top: Compared[];
  agencyName: string | null;
  agencyLogo: string | null;
};

const KEY = "droplens-report";
// localStorage (not sessionStorage) so the report survives opening in a new tab
export const saveReport = (d: ReportData) => localStorage.setItem(KEY, JSON.stringify(d));
export const loadReport = (): ReportData | null => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "null");
  } catch {
    return null;
  }
};
