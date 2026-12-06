"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { IdCard, Clock, CircleCheck, CircleX, Users, Newspaper, Images, Inbox, Plus, Activity, ArrowRight } from "lucide-react";
import { useCollection, useHydrated, useProfile } from "@/lib/data/hooks";
import { Card, PageHeader, StatCard } from "./ui";
import { ViewsSummary } from "./views-summary";
import { Button, EmptyState, StatusBadge } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";

const C = { green: "#155d30", deep: "#0a3d1f", gold: "#c8993a", goldLight: "#e8bc60", red: "#c0392b", amber: "#d4a017", slate: "#8a9a8f" };

function relTime(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return formatDate(iso, { day: "numeric", month: "short" });
}

export function Overview() {
  const hydrated = useHydrated();
  const apps = useCollection("applications");
  const leaders = useCollection("leaders");
  const news = useCollection("news");
  const media = useCollection("media");
  const social = useCollection("social");
  const msgs = useCollection("messages");
  const activity = useCollection("activity");
  const profile = useProfile();

  const stat = {
    total: apps.length,
    pending: apps.filter((a) => a.status === "pending").length,
    approved: apps.filter((a) => a.status === "approved").length,
    rejected: apps.filter((a) => a.status === "rejected").length,
  };

  const monthly = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const inMonth = apps.filter((a) => a.createdAt.startsWith(key));
      return {
        month: d.toLocaleDateString("en-GB", { month: "short" }),
        Pending: inMonth.filter((a) => a.status === "pending").length,
        Approved: inMonth.filter((a) => a.status === "approved").length,
        Rejected: inMonth.filter((a) => a.status === "rejected").length,
      };
    });
  }, [apps]);

  const byProvince = useMemo(() => {
    const m = new Map<string, number>();
    apps.forEach((a) => m.set(a.province, (m.get(a.province) ?? 0) + 1));
    return Array.from(m, ([name, value]) => ({ name: name.replace("Islamabad Capital Territory", "ICT").replace("Khyber Pakhtunkhwa", "KP").replace("Azad Jammu & Kashmir", "AJK"), value })).sort((a, b) => b.value - a.value);
  }, [apps]);

  const content = [
    { name: "Leaders", value: leaders.length, color: C.deep },
    { name: "News", value: news.length, color: C.green },
    { name: "Media", value: media.length, color: C.gold },
    { name: "Social posts", value: social.length, color: C.goldLight },
  ];
  const published = (arr: { status: string }[]) => arr.filter((x) => x.status === "published").length;

  return (
    <div>
      <PageHeader
        eyebrow="Dashboard"
        title={`Welcome, ${profile.displayName}`}
        text="Everything on the public website is controlled from here. Changes publish instantly."
        actions={<>
          <Link href="/PML!@dm!n73/news"><Button variant="outline" icon={<Plus size={15} />}>New article</Button></Link>
          <Link href="/PML!@dm!n73/members"><Button icon={<IdCard size={15} />}>Review applications</Button></Link>
        </>}
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total members" value={stat.approved} icon={<Users size={19} />} tone="green" hint={`${stat.total} applications received`} />
        <StatCard label="Pending applications" value={stat.pending} icon={<Clock size={19} />} tone="amber" hint="Awaiting review" />
        <StatCard label="Approved" value={stat.approved} icon={<CircleCheck size={19} />} tone="green" />
        <StatCard label="Rejected" value={stat.rejected} icon={<CircleX size={19} />} tone="red" />
        <StatCard label="Total leaders" value={leaders.length} icon={<Users size={19} />} tone="gold" hint={`${published(leaders)} published`} />
        <StatCard label="Published news" value={published(news)} icon={<Newspaper size={19} />} tone="slate" hint={`${news.filter((n) => n.status === "draft").length} drafts`} />
        <StatCard label="Media posts" value={media.length + social.length} icon={<Images size={19} />} tone="gold" hint={`${media.length} gallery · ${social.length} social`} />
        <StatCard label="Unread messages" value={msgs.filter((m) => !m.read).length} icon={<Inbox size={19} />} tone="slate" hint={`${msgs.length} total`} />
      </div>

      <ViewsSummary />

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card title="Applications — last 6 months" className="xl:col-span-2">
          {hydrated && (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthly} margin={{ left: -20, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e4ddc8" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#777" }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#777" }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: "rgba(200,153,58,.08)" }} contentStyle={{ borderRadius: 8, border: "1px solid #e4ddc8", fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Approved" stackId="a" fill={C.green} radius={[0, 0, 0, 0]} />
                  <Bar dataKey="Pending" stackId="a" fill={C.gold} />
                  <Bar dataKey="Rejected" stackId="a" fill={C.red} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          {apps.length === 0 && <p className="mt-2 text-center text-xs text-[var(--a-muted)]">No applications yet — submit one from the public Membership page to see it here.</p>}
        </Card>
        <Card title="Content library">
          {hydrated && (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={content} dataKey="value" nameKey="name" innerRadius={58} outerRadius={92} paddingAngle={3} stroke="none">
                    {content.map((c) => <Cell key={c.name} fill={c.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card title="Applications by province">
          {byProvince.length ? (
            hydrated && (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byProvince} layout="vertical" margin={{ left: 0, right: 12 }}>
                    <XAxis type="number" allowDecimals={false} hide />
                    <YAxis type="category" dataKey="name" width={88} tick={{ fontSize: 12, fill: "#777" }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                    <Bar dataKey="value" name="Applications" fill={C.gold} radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )
          ) : (
            <EmptyState title="No data yet" text="Province breakdown appears once applications arrive." />
          )}
        </Card>
        <Card title="Latest applications" actions={<Link href="/PML!@dm!n73/members" className="text-xs font-semibold text-gold hover:underline">View all</Link>}>
          {apps.length ? (
            <ul className="divide-y divide-[var(--a-border)]">
              {apps.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6).map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-2 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{a.fullName}</p>
                    <p className="text-xs text-[var(--a-muted)]">{a.city} · {relTime(a.createdAt)}</p>
                  </div>
                  <StatusBadge status={a.status} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No applications yet" />
          )}
        </Card>
        {profile.prefs.showActivity && (
          <Card title={<span className="flex items-center gap-2"><Activity size={16} /> Recent activity</span>}>
            {activity.length ? (
              <ol className="relative space-y-3 border-l border-[var(--a-border)] pl-4">
                {activity.slice(0, 8).map((a) => (
                  <li key={a.id} className="relative">
                    <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-gold bg-[var(--a-surface)]" />
                    <p className="text-sm"><span className="font-semibold capitalize">{a.action}</span> {a.entity.toLowerCase()} <span className="text-[var(--a-muted)]">“{a.label}”</span></p>
                    <p className="text-[0.7rem] text-[var(--a-muted)]">{relTime(a.at)}</p>
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState title="No activity yet" text="Edits, publications and reviews will be logged here." />
            )}
          </Card>
        )}
      </div>

      <Card title="Quick actions" className="mt-6">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Edit homepage hero", "/PML!@dm!n73/website"],
            ["Reorder homepage sections", "/PML!@dm!n73/homepage"],
            ["Add a leader", "/PML!@dm!n73/leaders"],
            ["Create a social post", "/PML!@dm!n73/social"],
          ].map(([l, h]) => (
            <Link key={h} href={h} className="group flex items-center justify-between rounded-md border border-[var(--a-border)] px-4 py-3 text-sm font-semibold hover:border-gold">
              {l} <ArrowRight size={15} className="text-gold transition-transform group-hover:translate-x-1" />
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}
