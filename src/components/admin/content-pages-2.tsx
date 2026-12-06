"use client";

import { isUploadedFile } from "@/lib/storage/media";

import { useMemo, useState } from "react";
import { Download, Eye, Search, Trash2, Mail, Phone, ExternalLink } from "lucide-react";
import type { Policy, Publication, TalentEntry, Wing } from "@/lib/data/types";
import { TALENT_FIELDS } from "@/lib/data/types";
import { CollectionManager, RowDate, type ManagerConfig } from "./collection-manager";
import { IconBtn, Notice, PageHeader, StringListEditor } from "./ui";
import { Button, EmptyState, Pill, SelectField, TextArea, TextField } from "@/components/ui/primitives";
import { MediaImg, MediaInput, Portrait } from "@/components/ui/media";
import { Modal, useConfirm, useToast } from "@/components/ui/feedback";
import { DynamicIcon, ICON_NAMES } from "@/components/icons/dynamic";
import { useCollection } from "@/lib/data/hooks";
import { repos, logActivity } from "@/lib/data/repository";
import { cn, csvCell, downloadText, formatDate, isSafeUrl, slugify } from "@/lib/utils";

const today = () => new Date().toISOString().slice(0, 10);
const Grid = ({ children }: { children: React.ReactNode }) => <div className="grid gap-4 sm:grid-cols-2">{children}</div>;
const IconPicker = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
  <div>
    <span className="label">Icon</span>
    <div className="mt-2 flex flex-wrap gap-1.5">
      {ICON_NAMES.map((n) => (
        <button key={n} type="button" aria-label={n} aria-pressed={value === n} onClick={() => onChange(n)} className={cn("grid h-9 w-9 place-items-center rounded border", value === n ? "border-gold bg-deep text-gold-light" : "border-line bg-white text-deep hover:border-mid")}>
          <DynamicIcon name={n} size={16} />
        </button>
      ))}
    </div>
  </div>
);

/* ═══ MANIFESTO / POLICIES ═════════════════════════════════════ */
const policyConfig: ManagerConfig<"policies"> = {
  collection: "policies",
  translatable: [{ path: "title", label: "Title" }, { path: "summary", label: "Summary", multiline: true }, { path: "body", label: "Detailed description", multiline: true }, { path: "points", label: "Key commitments", list: true }],
  title: "Manifesto Priorities",
  singular: "Policy",
  description: "Policy areas for the Manifesto page, the homepage priority tiles and the Manifesto menu.",
  row: (p: Policy) => ({ thumb: <MediaImg src={p.image} alt="" className="h-full w-full object-cover" />, primary: p.title, secondary: p.summary, meta: <span>/manifesto#{p.slug}</span> }),
  searchText: (p) => `${p.title} ${p.summary} ${p.body}`,
  createDefault: () => ({ slug: "", title: "", summary: "", body: "", icon: "Sparkles", image: "", points: [], status: "draft", order: 0 }),
  normalize: (p) => ({ ...p, slug: p.slug || slugify(p.title), points: p.points.map((x) => x.trim()).filter(Boolean) }),
  Form: ({ draft: p, patch, errors, isNew }) => (
    <div className="space-y-4">
      <TextField label="Title" required value={p.title} onChange={(e) => patch({ title: e.target.value, ...(isNew ? { slug: slugify(e.target.value) } : {}) })} error={errors.title} />
      <TextField label="Anchor slug" required value={p.slug} onChange={(e) => patch({ slug: slugify(e.target.value) })} error={errors.slug} hint={`/manifesto#${p.slug || "…"}`} />
      <TextArea label="Summary" required rows={2} value={p.summary} onChange={(e) => patch({ summary: e.target.value })} error={errors.summary} />
      <TextArea label="Detailed description" rows={5} value={p.body} onChange={(e) => patch({ body: e.target.value })} />
      <StringListEditor label="Key commitments" items={p.points} onChange={(points) => patch({ points })} placeholder="e.g. Support for SMEs" />
      <IconPicker value={p.icon} onChange={(icon) => patch({ icon })} />
      <MediaInput label="Image" value={p.image} onChange={(v) => patch({ image: v })} />
    </div>
  ),
  Preview: ({ draft: p }) => (
    <div className="space-y-4">
      <div className="relative aspect-[4/3] max-w-sm overflow-hidden rounded-md bg-deep">
        <MediaImg src={p.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#04140a] to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-end p-5">
          <span className="mb-3 grid h-10 w-10 place-items-center rounded-full bg-gold text-deep"><DynamicIcon name={p.icon} size={18} /></span>
          <h3 className="font-display text-2xl font-bold text-white">{p.title || "Policy title"}</h3>
        </div>
      </div>
      <div className="rounded-md bg-white p-5">
        <p className="font-display text-xl text-mid">{p.summary || "Summary"}</p>
        <p className="mt-2 font-serif text-ink-mid">{p.body}</p>
        <ul className="mt-3 list-disc pl-5 font-serif">{p.points.filter(Boolean).map((x, i) => <li key={i}>{x}</li>)}</ul>
      </div>
    </div>
  ),
  publicHref: (p) => `/manifesto#${p.slug}`,
};
export const PoliciesAdmin = () => <CollectionManager {...policyConfig} />;

/* ═══ PUBLICATIONS ═════════════════════════════════════════════ */
const pubConfig: ManagerConfig<"publications"> = {
  collection: "publications",
  translatable: [{ path: "title", label: "Title / series" }, { path: "edition", label: "Edition" }, { path: "description", label: "Description", multiline: true }],
  title: "Publications",
  singular: "Publication",
  description: "Newsletters, magazines and reports. Upload a PDF or link to an external file.",
  row: (p: Publication) => ({ thumb: <MediaImg src={p.cover} alt="" className="h-full w-full object-cover" />, primary: `${p.title} — ${p.edition}`, secondary: p.description, meta: <><RowDate iso={p.date} />{p.fileUrl ? <Pill>{isUploadedFile(p.fileUrl) ? "PDF uploaded" : "Linked"}</Pill> : <span>No file</span>}</> }),
  searchText: (p) => `${p.title} ${p.edition} ${p.description}`,
  createDefault: () => ({ title: "Party Newsletter", edition: "", date: today(), description: "", cover: "", fileUrl: "", status: "draft", order: 0 }),
  Form: ({ draft: p, patch, errors }) => (
    <div className="space-y-4">
      <Grid>
        <TextField label="Title / series" required value={p.title} onChange={(e) => patch({ title: e.target.value })} error={errors.title} />
        <TextField label="Edition" required value={p.edition} onChange={(e) => patch({ edition: e.target.value })} error={errors.edition} placeholder="e.g. December 2026" />
        <TextField label="Date" type="date" value={p.date} onChange={(e) => patch({ date: e.target.value })} />
      </Grid>
      <TextArea label="Description" rows={3} value={p.description} onChange={(e) => patch({ description: e.target.value })} />
      <MediaInput label="Cover image" value={p.cover} onChange={(v) => patch({ cover: v })} aspect="aspect-[3/4] max-w-[200px]" />
      <MediaInput label="Publication file (PDF)" kind="file" value={p.fileUrl} onChange={(v) => patch({ fileUrl: v })} error={errors.fileUrl} aspect="h-24" hint="Upload a PDF (max 20 MB) or paste a link." />
    </div>
  ),
  Preview: ({ draft: p }) => (
    <div className="max-w-[240px]">
      <div className="relative aspect-[3/4] overflow-hidden rounded-sm bg-deep shadow-lg">
        <MediaImg src={p.cover} alt="" className="h-full w-full object-cover opacity-55" />
        <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-b from-deep/85 via-transparent to-deep p-5">
          <span className="font-sans text-[0.6rem] font-bold uppercase tracking-[0.2em] text-gold-light">{p.title}</span>
          <span className="font-display text-2xl font-bold text-white">{p.edition || "Edition"}</span>
        </div>
      </div>
      <p className="mt-2 font-serif text-ink-mid">{p.description}</p>
    </div>
  ),
  publicHref: () => "/publications",
};
export const PublicationsAdmin = () => <CollectionManager {...pubConfig} />;

/* ═══ WINGS ════════════════════════════════════════════════════ */
const wingConfig: ManagerConfig<"wings"> = {
  collection: "wings",
  translatable: [{ path: "name", label: "Wing name" }, { path: "head", label: "Head of wing" }, { path: "description", label: "Description", multiline: true }],
  title: "Party Wings",
  singular: "Wing",
  description: "Wings listed on the Wings page and under About → Party Wings.",
  row: (w: Wing) => ({ thumb: <span className="grid h-full w-full place-items-center text-gold-light"><DynamicIcon name={w.icon} /></span>, primary: w.name, secondary: w.description, meta: w.head ? <span>Head: {w.head}</span> : undefined }),
  searchText: (w) => `${w.name} ${w.description} ${w.head ?? ""}`,
  createDefault: () => ({ name: "", nameUrdu: "", description: "", head: "", icon: "Users", image: "", contact: "", status: "draft", order: 0 }),
  Form: ({ draft: w, patch, errors }) => (
    <div className="space-y-4">
      <Grid>
        <TextField label="Wing name" required value={w.name} onChange={(e) => patch({ name: e.target.value })} error={errors.name} />
        <TextField label="Name in Urdu" dir="rtl" value={w.nameUrdu ?? ""} onChange={(e) => patch({ nameUrdu: e.target.value })} />
        <TextField label="Head of wing" value={w.head ?? ""} onChange={(e) => patch({ head: e.target.value })} />
        <TextField label="Contact (email / phone)" value={w.contact ?? ""} onChange={(e) => patch({ contact: e.target.value })} />
      </Grid>
      <TextArea label="Description" required rows={3} value={w.description} onChange={(e) => patch({ description: e.target.value })} error={errors.description} />
      <IconPicker value={w.icon} onChange={(icon) => patch({ icon })} />
      <MediaInput label="Banner image (optional)" value={w.image} onChange={(v) => patch({ image: v })} />
    </div>
  ),
  Preview: ({ draft: w }) => (
    <article className="max-w-xs overflow-hidden rounded-md border border-line bg-white">
      {w.image ? <MediaImg src={w.image} alt="" className="aspect-video w-full object-cover" /> : <div className="h-2 bg-gradient-to-r from-deep via-mid to-gold" />}
      <div className="p-5">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-deep text-gold-light"><DynamicIcon name={w.icon} size={20} /></span>
        <h3 className="mt-3 font-display text-2xl text-deep">{w.name || "Wing name"}</h3>
        {w.nameUrdu && <p dir="rtl" className="font-urdu text-lg text-gold">{w.nameUrdu}</p>}
        <p className="mt-2 font-serif text-ink-mid">{w.description}</p>
      </div>
    </article>
  ),
  publicHref: () => "/wings",
};
export const WingsAdmin = () => <CollectionManager {...wingConfig} />;

/* ═══ TALENT BANK INBOX ════════════════════════════════════════ */
const T_STATUS: TalentEntry["status"][] = ["new", "shortlisted", "contacted", "archived"];
export function TalentAdmin() {
  const list = useCollection("talent");
  const toast = useToast();
  const confirm = useConfirm();
  const [q, setQ] = useState("");
  const [field, setField] = useState("all");
  const [status, setStatus] = useState("all");
  const [viewing, setViewing] = useState<string | null>(null);
  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return list
      .filter((x) => (field === "all" || x.field === field) && (status === "all" || x.status === status))
      .filter((x) => !t || [x.fullName, x.email, x.city, x.profession].join(" ").toLowerCase().includes(t))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [list, q, field, status]);
  const cur = list.find((x) => x.id === viewing) ?? null;

  function exportCsv() {
    const cols: [string, (x: TalentEntry) => unknown][] = [["Name", (x) => x.fullName], ["Email", (x) => x.email], ["Phone", (x) => x.phone], ["City", (x) => x.city], ["Profession", (x) => x.profession], ["Field", (x) => x.field], ["Experience", (x) => x.experience], ["Qualification", (x) => x.qualification], ["Profile", (x) => x.profileUrl], ["Contribution", (x) => x.contribution], ["Status", (x) => x.status], ["Submitted", (x) => x.createdAt]];
    downloadText(`pmlkqk-talent-bank-${today()}.csv`, [cols.map(([h]) => csvCell(h)).join(","), ...rows.map((x) => cols.map(([, f]) => csvCell(f(x))).join(","))].join("\n"));
    logActivity("exported", "Talent Bank", `${rows.length} rows`);
    toast(`Exported ${rows.length} profile(s)`);
  }
  async function remove(x: TalentEntry) {
    if (!(await confirm({ title: "Delete this profile?", confirmLabel: "Delete", danger: true }))) return;
    repos.talent.remove(x.id);
    setViewing(null);
    toast("Profile deleted");
  }

  return (
    <div>
      <PageHeader title="Talent Bank" text="Professionals who registered on the public Talent Bank page." actions={<Button variant="outline" icon={<Download size={15} />} onClick={exportCsv} disabled={!rows.length}>Export CSV</Button>} />
      <div className="rounded-lg border border-[var(--a-border)] bg-[var(--a-surface)] shadow-sm">
        <div className="flex flex-col gap-3 border-b border-[var(--a-border)] p-3 md:flex-row">
          <label className="relative flex-1"><span className="sr-only">Search</span><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--a-muted)]" /><input className="input !py-2 !pl-9" placeholder="Search name, email, city, profession…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <select aria-label="Field" className="input !w-auto !py-2" value={field} onChange={(e) => setField(e.target.value)}><option value="all">All fields</option>{TALENT_FIELDS.map((f) => <option key={f}>{f}</option>)}</select>
          <select aria-label="Status" className="input !w-auto !py-2" value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">All statuses</option>{T_STATUS.map((s) => <option key={s} value={s} className="capitalize">{s}</option>)}</select>
        </div>
        {rows.length ? (
          <ul className="divide-y divide-[var(--a-border)]">
            {rows.map((x) => (
              <li key={x.id} className="flex flex-col gap-2 p-3 hover:bg-[var(--a-hover)] md:flex-row md:items-center">
                <button className="flex-1 text-left" onClick={() => setViewing(x.id)}>
                  <p className="font-semibold">{x.fullName} <span className="font-normal text-[var(--a-muted)]">· {x.profession}</span></p>
                  <p className="text-xs text-[var(--a-muted)]">{x.field} · {x.city} · {formatDate(x.createdAt, { day: "numeric", month: "short", year: "numeric" })}</p>
                </button>
                <div className="flex items-center gap-1.5">
                  <select aria-label="Change status" className="input !h-8 !w-auto !py-0 !text-xs capitalize" value={x.status} onChange={(e) => { repos.talent.update(x.id, { status: e.target.value as TalentEntry["status"] }, { log: `marked ${e.target.value}` }); toast(`Marked as ${e.target.value}`); }}>
                    {T_STATUS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <IconBtn label="View" onClick={() => setViewing(x.id)}><Eye size={14} /></IconBtn>
                  <IconBtn label="Delete" danger onClick={() => void remove(x)}><Trash2 size={14} /></IconBtn>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="p-6"><EmptyState title={list.length ? "No profiles match" : "No Talent Bank profiles yet"} text="Profiles submitted at /talent-bank appear here instantly." /></div>
        )}
      </div>
      <Modal open={!!cur} onClose={() => setViewing(null)} size="md" title="Talent profile">
        {cur && (
          <div className="admin p-6">
            <h3 className="font-display text-2xl text-deep">{cur.fullName}</h3>
            <p className="text-sm text-ink-soft">{cur.profession} · {cur.field}</p>
            <div className="mt-4 flex flex-wrap gap-4 text-sm">
              <a href={`mailto:${cur.email}`} className="flex items-center gap-1 text-mid hover:underline"><Mail size={14} /> {cur.email}</a>
              <span className="flex items-center gap-1"><Phone size={14} /> {cur.phone}</span>
              {isSafeUrl(cur.profileUrl) && <a href={cur.profileUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-mid hover:underline"><ExternalLink size={14} /> Profile</a>}
            </div>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
              {[["City", cur.city], ["Experience", cur.experience || "—"], ["Qualification", cur.qualification || "—"]].map(([k, v]) => <div key={k}><dt className="text-[0.7rem] uppercase tracking-wider text-ink-soft">{k}</dt><dd className="font-medium">{v}</dd></div>)}
            </dl>
            <p className="mt-4 text-[0.7rem] uppercase tracking-wider text-ink-soft">Contribution</p>
            <p className="mt-1 whitespace-pre-line leading-relaxed">{cur.contribution}</p>
          </div>
        )}
      </Modal>
      <div className="mt-4"><Notice>Talent Bank entries are stored encrypted on the server and are visible only to signed-in administrators.</Notice></div>
    </div>
  );
}
