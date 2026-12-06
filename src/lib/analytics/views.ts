/**
 * Page-view counter for the Views Summary on the admin dashboard.
 *
 * Every public page view is sent to the server (POST /api/v1/view) and counted in the database,
 * so the summary covers every visitor. Days follow Pakistan time (Asia/Karachi).
 */
import { api } from "@/lib/api/client";

const SESSION_KEY = "pmlkqk:visit";

export interface ViewStore {
  /** page views per day, "YYYY-MM-DD" → count */
  days: Record<string, number>;
  /** visits (browser sessions) per day */
  visits: Record<string, number>;
  /** all-time page views per path */
  pages: Record<string, number>;
  since: string;
}

const PK = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" });
/** Calendar day in Pakistan time, e.g. 2026-12-04. */
export const dayKey = (d = new Date()) => PK.format(d);

/** Called on every public page view. A new browser session also counts as a visit. */
export function recordView(path: string) {
  if (typeof window === "undefined") return;
  let newVisit = false;
  try {
    if (!sessionStorage.getItem(SESSION_KEY)) { sessionStorage.setItem(SESSION_KEY, "1"); newVisit = true; }
  } catch { /* private mode */ }
  void api.post("/api/v1/view", { path, newVisit }, { keepalive: true, quiet: true }).catch(() => {});
}

/** Totals for the admin dashboard. */
export async function fetchViews(): Promise<ViewStore> {
  return api.get<ViewStore>("/api/v1/admin/views");
}

/* ── Summaries ─────────────────────────────────────────────────── */
const sumRange = (m: Record<string, number>, days: number) => {
  let total = 0;
  for (let i = 0; i < days; i++) total += m[dayKey(new Date(Date.now() - i * 86400000))] ?? 0;
  return total;
};

export function summarise(v: ViewStore) {
  const today = dayKey();
  const yesterday = dayKey(new Date(Date.now() - 86400000));
  return {
    today: v.days[today] ?? 0,
    yesterday: v.days[yesterday] ?? 0,
    week: sumRange(v.days, 7),
    prevWeek: sumRange(v.days, 14) - sumRange(v.days, 7),
    month: sumRange(v.days, 30),
    year: sumRange(v.days, 365),
    visitsToday: v.visits[today] ?? 0,
    visitsWeek: sumRange(v.visits, 7),
    visitsMonth: sumRange(v.visits, 30),
    visitsYear: sumRange(v.visits, 365),
    allTime: Object.values(v.pages).reduce((a, b) => a + b, 0),
  };
}

/** Views per day for the last `n` days, oldest first. */
export function dailySeries(v: ViewStore, n = 30) {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.now() - (n - 1 - i) * 86400000);
    const k = dayKey(d);
    return { key: k, label: d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }), views: v.days[k] ?? 0, visits: v.visits[k] ?? 0 };
  });
}

/** Views per calendar month for the last 12 months, oldest first. */
export function monthlySeries(v: ViewStore) {
  const now = new Date();
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
    const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    let views = 0, visits = 0;
    for (const [k, n] of Object.entries(v.days)) if (k.startsWith(prefix)) views += n;
    for (const [k, n] of Object.entries(v.visits)) if (k.startsWith(prefix)) visits += n;
    return { key: prefix, label: d.toLocaleDateString("en-GB", { month: "short", year: "2-digit" }), views, visits };
  });
}

export function topPages(v: ViewStore, n = 6) {
  return Object.entries(v.pages).sort((a, b) => b[1] - a[1]).slice(0, n).map(([path, views]) => ({ path, views }));
}
