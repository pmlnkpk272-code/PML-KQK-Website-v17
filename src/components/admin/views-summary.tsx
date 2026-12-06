"use client";

import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Eye, CalendarDays, CalendarRange, CalendarClock, TrendingUp, TrendingDown, RefreshCw } from "lucide-react";
import { dailySeries, fetchViews, monthlySeries, summarise, topPages, type ViewStore } from "@/lib/analytics/views";
import { Card } from "./ui";

const PAGE_NAMES: Record<string, string> = {
  "/": "Home", "/about": "About", "/leadership": "Leadership", "/history": "History", "/vision": "Vision", "/news": "News", "/media": "Media",
  "/membership": "Membership", "/social": "Social Media", "/contact": "Contact", "/manifesto": "Manifesto", "/wings": "Party Wings",
  "/publications": "Publications", "/constitution": "Constitution", "/talent-bank": "Talent Bank",
};
const pageName = (p: string) => PAGE_NAMES[p] ?? (p.startsWith("/news/") ? `News · ${p.slice(6).replace(/-/g, " ")}` : p);
const fmt = (n: number) => n.toLocaleString("en-US");

function Tile({ label, value, sub, icon, trend }: { label: string; value: number; sub: string; icon: React.ReactNode; trend?: number }) {
  return (
    <div className="rounded-md border border-[var(--a-border)] bg-[var(--a-surface)] p-4">
      <div className="flex items-center justify-between">
        <p className="font-sans text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-[var(--a-muted)]">{label}</p>
        <span className="grid h-8 w-8 place-items-center rounded-full bg-[#0a3d1f]/10 text-[#0a3d1f] dark:bg-white/10 dark:text-[#e8bc60]">{icon}</span>
      </div>
      <p className="mt-2 font-display text-3xl font-bold text-[var(--a-heading)]">{fmt(value)}</p>
      <p className="mt-1 flex items-center gap-1 font-sans text-xs text-[var(--a-muted)]">
        {trend !== undefined && trend !== 0 && (trend > 0 ? <TrendingUp size={13} className="text-[#155d30]" /> : <TrendingDown size={13} className="text-[#c0392b]" />)}
        {sub}
      </p>
    </div>
  );
}

/** Views Summary: today, last 7 days, last 30 days and last 12 months, with charts and top pages. */
export function ViewsSummary() {
  const [v, setV] = useState<ViewStore | null>(null);
  const [loading, setLoading] = useState(false);
  const [range, setRange] = useState<"30d" | "12m">("30d");
  const load = () => { setLoading(true); fetchViews().then(setV).catch(() => {}).finally(() => setLoading(false)); };
  useEffect(() => { load(); const t = setInterval(load, 60_000); return () => clearInterval(t); }, []);
  const s = useMemo(() => (v ? summarise(v) : null), [v]);
  const series = useMemo(() => (v ? (range === "30d" ? dailySeries(v, 30) : monthlySeries(v)) : []), [v, range]);
  const top = useMemo(() => (v ? topPages(v) : []), [v]);
  if (!v || !s) return null;
  const pct = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 100) : 0);

  return (
    <Card
      title={<span className="flex items-center gap-2"><Eye size={16} /> Views summary</span>}
      className="mt-6"
      actions={
        <div className="flex items-center gap-2">
          <div className="flex rounded-full border border-[var(--a-border)] p-0.5 font-sans text-xs" role="tablist" aria-label="Chart range">
            {(["30d", "12m"] as const).map((r) => (
              <button key={r} role="tab" aria-selected={range === r} onClick={() => setRange(r)} className={`rounded-full px-3 py-1 font-semibold ${range === r ? "bg-[#0a3d1f] text-white" : "text-[var(--a-muted)]"}`}>
                {r === "30d" ? "Daily · 30 days" : "Monthly · 12 months"}
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-label="Refresh view counts"
            title="Refresh"
            onClick={load}
            className="grid h-8 w-8 place-items-center rounded-full border border-[var(--a-border)] text-[var(--a-muted)] hover:text-[var(--a-heading)]"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="Today" value={s.today} icon={<Eye size={15} />} trend={pct(s.today, s.yesterday)} sub={`${fmt(s.visitsToday)} visits · yesterday ${fmt(s.yesterday)}`} />
        <Tile label="Last 7 days" value={s.week} icon={<CalendarDays size={15} />} trend={pct(s.week, s.prevWeek)} sub={`${fmt(s.visitsWeek)} visits · previous week ${fmt(s.prevWeek)}`} />
        <Tile label="Last 30 days" value={s.month} icon={<CalendarRange size={15} />} sub={`${fmt(s.visitsMonth)} visits`} />
        <Tile label="Last 12 months" value={s.year} icon={<CalendarClock size={15} />} sub={`${fmt(s.visitsYear)} visits · ${fmt(s.allTime)} all time`} />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <div className="h-64 min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={series} margin={{ left: -18, right: 6, top: 6 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--a-border)" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--a-muted)" }} interval={range === "30d" ? 4 : 0} tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--a-muted)" }} tickLine={false} axisLine={false} />
              <Tooltip cursor={{ fill: "rgba(200,153,58,.12)" }} contentStyle={{ borderRadius: 8, border: "1px solid var(--a-border)", fontSize: 12 }} />
              <Bar dataKey="views" name="Page views" fill="#155d30" radius={[4, 4, 0, 0]} />
              <Bar dataKey="visits" name="Visits" fill="#c8993a" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div>
          <p className="mb-2 font-sans text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-[var(--a-muted)]">Most viewed pages</p>
          {top.length ? (
            <ul className="space-y-1.5">
              {top.map((p) => (
                <li key={p.path} className="relative overflow-hidden rounded border border-[var(--a-border)] px-3 py-2 font-sans text-sm">
                  <span className="absolute inset-y-0 left-0 bg-[#c8993a]/15" style={{ width: `${(p.views / top[0].views) * 100}%` }} aria-hidden />
                  <span className="relative flex justify-between gap-3"><span className="truncate capitalize">{pageName(p.path)}</span><span className="font-semibold">{fmt(p.views)}</span></span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded border border-dashed border-[var(--a-border)] p-4 text-center font-sans text-sm text-[var(--a-muted)]">No views recorded yet. Open the public website and they will appear here.</p>
          )}
        </div>
      </div>
      <p className="mt-4 font-sans text-xs text-[var(--a-muted)]">
        Counted since {new Date(v.since).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}. A page view is each page opened; a visit is one browsing session.
        Counts cover every visitor to the website (search-engine robots are not counted); days follow Pakistan time.
      </p>
    </Card>
  );
}
