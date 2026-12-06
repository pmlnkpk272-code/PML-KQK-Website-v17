"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Copy, Eye, Pencil, Plus, Search, Star, Trash2, Save, Send, EyeOff, Archive, Monitor } from "lucide-react";
import type { CollectionName, Collections, Publishable, PublishStatus } from "@/lib/data/types";
import { PUBLISH_STATUSES } from "@/lib/data/types";
import { useCollection, byOrder } from "@/lib/data/hooks";
import { repos } from "@/lib/data/repository";
import type { FieldErrors } from "@/lib/data/validation";
import { Button, EmptyState, StatusBadge } from "@/components/ui/primitives";
import { Modal, useConfirm, useToast } from "@/components/ui/feedback";
import { IconBtn, PageHeader } from "./ui";
import { cn, formatDate } from "@/lib/utils";
import { LangScope, localize } from "@/lib/i18n";
import { LangTabs, UrduFields, type UrduField } from "./urdu-fields";

type PubKey = "leaders" | "history" | "news" | "media" | "social" | "policies" | "publications" | "wings";
type Item<K extends PubKey> = Collections[K][number];

export interface ManagerConfig<K extends PubKey> {
  collection: K;
  title: string;
  singular: string;
  description: string;
  /** Row summary renderer */
  row: (item: Item<K>) => { thumb?: ReactNode; primary: ReactNode; secondary?: ReactNode; meta?: ReactNode };
  searchText: (item: Item<K>) => string;
  filter?: { label: string; options: { value: string; label: string }[]; get: (item: Item<K>) => string };
  createDefault: () => Omit<Item<K>, "id" | "createdAt" | "updatedAt">;
  Form: (p: { draft: Item<K>; patch: (p: Partial<Item<K>>) => void; errors: FieldErrors; isNew: boolean }) => ReactNode;
  Preview: (p: { draft: Item<K> }) => ReactNode;
  hasFeatured?: boolean;
  /** Called before save to normalise derived fields (e.g. slug). */
  normalize?: (draft: Item<K>) => Item<K>;
  publicHref?: (item: Item<K>) => string | null;
  /** Fields that can be translated into Urdu (stored in item.i18n.ur). */
  translatable?: UrduField[];
}

export function CollectionManager<K extends PubKey>(cfg: ManagerConfig<K>) {
  const items = useCollection(cfg.collection as CollectionName) as unknown as Item<K>[];
  const repo = repos[cfg.collection] as unknown as {
    create: (x: unknown) => { ok: true; data: Item<K> } | { ok: false; errors: FieldErrors; message: string };
    update: (id: string, p: unknown, o?: { log?: string | false }) => { ok: true; data: Item<K> } | { ok: false; errors: FieldErrors; message: string };
    remove: (id: string) => { ok: boolean; message?: string };
    setStatus: (id: string, s: PublishStatus) => { ok: boolean; message?: string };
    reorder: (ids: string[]) => { ok: boolean };
    nextOrder: () => number;
  };
  const toast = useToast();
  const confirm = useConfirm();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<PublishStatus | "all">("all");
  const [filter, setFilter] = useState("all");
  const [editing, setEditing] = useState<{ draft: Item<K>; isNew: boolean } | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [previewing, setPreviewing] = useState<Item<K> | null>(null);
  const [mobileTab, setMobileTab] = useState<"form" | "preview">("form");
  const [editLang, setEditLang] = useState<"en" | "ur">("en");

  const sorted = useMemo(() => (items as unknown as Publishable[]).slice().sort(byOrder) as unknown as Item<K>[], [items]);
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return sorted.filter(
      (x) =>
        (status === "all" || (x as Publishable).status === status) &&
        (filter === "all" || !cfg.filter || cfg.filter.get(x) === filter) &&
        (!t || cfg.searchText(x).toLowerCase().includes(t)),
    );
  }, [sorted, q, status, filter, cfg]);
  const canReorder = !q && status === "all" && filter === "all";
  const counts = useMemo(() => Object.fromEntries(PUBLISH_STATUSES.map((s) => [s, (items as unknown as Publishable[]).filter((x) => x.status === s).length])), [items]);

  function openNew() {
    const d = { ...cfg.createDefault(), id: "", createdAt: "", updatedAt: "", order: repo.nextOrder() } as Item<K>;
    setErrors({});
    setMobileTab("form");
    setEditLang("en");
    setEditing({ draft: d, isNew: true });
  }
  function openEdit(item: Item<K>) {
    setErrors({});
    setMobileTab("form");
    setEditLang("en");
    setEditing({ draft: structuredClone(item), isNew: false });
  }
  function duplicate(item: Item<K>) {
    const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = structuredClone(item) as Item<K> & Record<string, unknown>;
    const copy = { ...rest, status: "draft", order: repo.nextOrder() } as Record<string, unknown>;
    if ("title" in copy) copy.title = `${copy.title} (copy)`;
    if ("name" in copy) copy.name = `${copy.name} (copy)`;
    if ("slug" in copy) copy.slug = `${copy.slug}-copy-${Date.now().toString(36).slice(-4)}`;
    if ("featured" in copy) copy.featured = false;
    const res = repo.create(copy);
    if (res.ok) toast(`${cfg.singular} duplicated as draft`);
    else toast(res.message, "error");
  }

  function save(nextStatus?: PublishStatus) {
    if (!editing) return;
    let d = { ...editing.draft } as Item<K>;
    if (nextStatus) (d as Publishable).status = nextStatus;
    if (cfg.normalize) d = cfg.normalize(d);
    const { id, createdAt: _c, updatedAt: _u, ...body } = d as Item<K> & Record<string, unknown>;
    const res = editing.isNew ? repo.create(body) : repo.update(id as string, body, { log: nextStatus === "published" ? "published" : nextStatus === "draft" ? "saved draft" : "updated" });
    if (!res.ok) {
      setErrors(res.errors);
      setMobileTab("form");
      toast(res.message, "error");
      return;
    }
    toast(nextStatus === "published" ? `${cfg.singular} published — live on the website` : nextStatus === "draft" ? `${cfg.singular} saved as draft` : `${cfg.singular} saved`);
    setEditing(null);
  }

  async function remove(item: Item<K>) {
    const ok = await confirm({ title: `Delete this ${cfg.singular.toLowerCase()}?`, text: "This permanently removes it from the website and the dashboard. This cannot be undone.", confirmLabel: "Delete", danger: true });
    if (!ok) return;
    const res = repo.remove(item.id);
    if (res.ok) {
      toast(`${cfg.singular} deleted`);
      if (editing?.draft.id === item.id) setEditing(null);
    } else toast(res.message ?? "Delete failed", "error");
  }

  async function changeStatus(item: Item<K>, s: PublishStatus) {
    if (s === "archived") {
      const ok = await confirm({ title: `Archive this ${cfg.singular.toLowerCase()}?`, text: "Archived content is hidden from the website but kept in the dashboard.", confirmLabel: "Archive" });
      if (!ok) return;
    }
    const res = repo.setStatus(item.id, s);
    if (res.ok) toast(`Status changed to ${s}`);
    else toast(res.message ?? "Could not change status", "error");
  }

  function move(index: number, dir: -1 | 1) {
    const ids = list.map((x) => x.id);
    const j = index + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[index], ids[j]] = [ids[j], ids[index]];
    repo.reorder(ids);
  }

  const patch = (p: Partial<Item<K>>) => setEditing((e) => (e ? { ...e, draft: { ...e.draft, ...p } as Item<K> } : e));
  const draftStatus = editing ? (editing.draft as Publishable).status : "draft";

  return (
    <div>
      <PageHeader title={cfg.title} text={cfg.description} actions={<Button icon={<Plus size={16} />} onClick={openNew}>New {cfg.singular}</Button>} />

      <div className="mb-4 flex flex-wrap gap-2">
        {(["all", ...PUBLISH_STATUSES] as const).map((s) => (
          <button key={s} onClick={() => setStatus(s)} className={cn("rounded-full border px-3 py-1 text-xs font-semibold capitalize", status === s ? "border-deep bg-deep text-gold-light" : "border-[var(--a-border)] bg-[var(--a-surface)] hover:border-mid")}>
            {s} <span className="opacity-60">{s === "all" ? items.length : counts[s]}</span>
          </button>
        ))}
      </div>

      <div className="rounded-lg border border-[var(--a-border)] bg-[var(--a-surface)] shadow-sm">
        <div className="flex flex-col gap-3 border-b border-[var(--a-border)] p-3 sm:flex-row sm:items-center">
          <label className="relative flex-1">
            <span className="sr-only">Search</span>
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--a-muted)]" />
            <input className="input !py-2 !pl-9" placeholder={`Search ${cfg.title.toLowerCase()}…`} value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          {cfg.filter && (
            <select aria-label={cfg.filter.label} className="input !w-auto !py-2" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">All {cfg.filter.label.toLowerCase()}</option>
              {cfg.filter.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          )}
        </div>

        {list.length === 0 ? (
          <div className="p-6">
            <EmptyState title={items.length ? "Nothing matches these filters" : `No ${cfg.title.toLowerCase()} yet`} text={items.length ? "Adjust the search or filters." : `Create your first ${cfg.singular.toLowerCase()}.`} action={!items.length && <Button icon={<Plus size={16} />} onClick={openNew}>New {cfg.singular}</Button>} />
          </div>
        ) : (
          <ul className="divide-y divide-[var(--a-border)]">
            {list.map((item, i) => {
              const r = cfg.row(item);
              const pub = item as unknown as Publishable & { featured?: boolean };
              const href = cfg.publicHref?.(item);
              return (
                <li key={item.id} className="flex flex-col gap-3 p-3 transition hover:bg-[var(--a-hover)] md:flex-row md:items-center">
                  {canReorder && (
                    <div className="hidden flex-col gap-1 md:flex">
                      <button aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="grid h-5 w-6 place-items-center rounded text-[var(--a-muted)] hover:bg-gold-pale hover:text-deep disabled:opacity-25"><ArrowUp size={13} /></button>
                      <button aria-label="Move down" disabled={i === list.length - 1} onClick={() => move(i, 1)} className="grid h-5 w-6 place-items-center rounded text-[var(--a-muted)] hover:bg-gold-pale hover:text-deep disabled:opacity-25"><ArrowDown size={13} /></button>
                    </div>
                  )}
                  <button onClick={() => openEdit(item)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                    {r.thumb && <div className="h-14 w-14 shrink-0 overflow-hidden rounded-md bg-deep">{r.thumb}</div>}
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[var(--a-heading)]">{r.primary}</p>
                      {r.secondary && <p className="truncate text-xs text-[var(--a-muted)]">{r.secondary}</p>}
                      {(r.meta || cfg.translatable) && (
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[0.7rem] text-[var(--a-muted)]">
                          {r.meta}
                          {cfg.translatable && (Object.keys((item as { i18n?: { ur?: object } }).i18n?.ur ?? {}).length ? <span className="rounded-full bg-[#eafaf1] px-2 font-urdu text-[#1e8449]">اردو ✓</span> : <span className="rounded-full bg-[#f1f1f1] px-2">EN only</span>)}
                        </div>
                      )}
                    </div>
                  </button>
                  <div className="flex flex-wrap items-center gap-1.5 md:justify-end">
                    <StatusBadge status={pub.status} />
                    <select aria-label="Change status" className="input !h-8 !w-auto !py-0 !text-xs" value={pub.status} onChange={(e) => void changeStatus(item, e.target.value as PublishStatus)}>
                      {PUBLISH_STATUSES.map((s) => <option key={s} value={s}>{s === "published" ? "Publish" : s === "unpublished" ? "Unpublish" : s === "archived" ? "Archive" : "Draft"}</option>)}
                    </select>
                    {cfg.hasFeatured && (
                      <IconBtn label={pub.featured ? "Unfeature" : "Feature"} active={pub.featured} onClick={() => repo.update(item.id, { featured: !pub.featured }, { log: pub.featured ? "unfeatured" : "featured" })}>
                        <Star size={14} fill={pub.featured ? "currentColor" : "none"} />
                      </IconBtn>
                    )}
                    <IconBtn label="Preview" onClick={() => setPreviewing(item)}><Eye size={14} /></IconBtn>
                    {href && pub.status === "published" && <a href={href} target="_blank" rel="noreferrer" aria-label="Open on website" title="Open on website" className="grid h-8 w-8 place-items-center rounded border border-[var(--a-border)] hover:border-mid"><Monitor size={14} /></a>}
                    <IconBtn label="Edit" onClick={() => openEdit(item)}><Pencil size={14} /></IconBtn>
                    <IconBtn label="Duplicate" onClick={() => duplicate(item)}><Copy size={14} /></IconBtn>
                    <IconBtn label="Delete" danger onClick={() => void remove(item)}><Trash2 size={14} /></IconBtn>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {!canReorder && list.length > 1 && <p className="border-t border-[var(--a-border)] px-4 py-2 text-[0.7rem] text-[var(--a-muted)]">Clear search and filters to reorder items.</p>}
      </div>

      {/* Editor with live preview */}
      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        size="full"
        title={editing ? `${editing.isNew ? "New" : "Edit"} ${cfg.singular}` : ""}
        footer={
          editing && (
            <>
              {!editing.isNew && (
                <>
                  <Button variant="ghost" size="sm" icon={<Trash2 size={14} />} className="!text-[#9b2c2c] mr-auto" onClick={() => void remove(editing.draft)}>Delete</Button>
                  {draftStatus === "published" && <Button variant="outline" size="sm" icon={<EyeOff size={14} />} onClick={() => save("unpublished")}>Unpublish</Button>}
                  {draftStatus !== "archived" && <Button variant="outline" size="sm" icon={<Archive size={14} />} onClick={() => save("archived")}>Archive</Button>}
                </>
              )}
              <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
              <Button variant="outline" icon={<Save size={15} />} onClick={() => save("draft")}>Save as Draft</Button>
              {!editing.isNew && draftStatus === "published" && <Button variant="gold" icon={<Save size={15} />} onClick={() => save()}>Save changes</Button>}
              <Button icon={<Send size={15} />} onClick={() => save("published")}>{draftStatus === "published" ? "Update & keep live" : "Publish"}</Button>
            </>
          )
        }
      >
        {editing && (
          <div>
            <div className="flex border-b border-line lg:hidden">
              {(["form", "preview"] as const).map((t) => (
                <button key={t} onClick={() => setMobileTab(t)} className={cn("flex-1 py-2.5 font-sans text-sm font-semibold capitalize", mobileTab === t ? "border-b-2 border-gold text-deep" : "text-ink-soft")}>{t === "form" ? "Edit" : "Live preview"}</button>
              ))}
            </div>
            <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <div className={cn("admin p-5 lg:border-r lg:border-line", mobileTab !== "form" && "hidden lg:block")}>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-xs text-ink-soft">Current status: <StatusBadge status={draftStatus} /></span>
                  {cfg.translatable && <LangTabs value={editLang} onChange={setEditLang} />}
                </div>
                {editLang === "ur" && cfg.translatable ? (
                  <UrduFields record={editing.draft as Item<K> & { i18n?: { ur?: Record<string, unknown> } }} fields={cfg.translatable} onChange={(next) => setEditing((e) => (e ? { ...e, draft: next as Item<K> } : e))} />
                ) : (
                  <cfg.Form draft={editing.draft} patch={patch} errors={errors} isNew={editing.isNew} />
                )}
              </div>
              <div className={cn("bg-[#efece3] p-5", mobileTab !== "preview" && "hidden lg:block")}>
                <p className="mb-3 flex items-center gap-2 font-sans text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-ink-soft"><Eye size={13} /> Live preview — {editLang === "ur" ? "Urdu version" : "exactly as it will appear on the website"}</p>
                <div className="lg:sticky lg:top-0">
                  {editLang === "ur" ? (
                    <LangScope lang="ur"><cfg.Preview draft={localize(editing.draft, "ur")} /></LangScope>
                  ) : (
                    <cfg.Preview draft={editing.draft} />
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!previewing} onClose={() => setPreviewing(null)} size="lg" title={previewing ? `Preview · ${cfg.singular}` : ""}>
        {previewing && <div className="bg-[#efece3] p-6"><cfg.Preview draft={previewing} /></div>}
      </Modal>
    </div>
  );
}

export function RowDate({ iso }: { iso: string }) {
  return <span>{formatDate(iso, { day: "numeric", month: "short", year: "numeric" })}</span>;
}
