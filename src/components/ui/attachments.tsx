"use client";

import { useRef, useState } from "react";
import { Download, FileArchive, FileSpreadsheet, FileText, FileType2, File as FileIcon, Image as ImageIcon, LoaderCircle, Paperclip, Presentation, Trash2, UploadCloud } from "lucide-react";
import type { Attachment } from "@/lib/data/types";
import { storeDocument, MAX_DOC_MB } from "@/lib/storage/media";
import { useMediaUrl } from "@/lib/data/hooks";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

function iconFor(name: string) {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (["xls", "xlsx", "csv", "ods", "tsv"].includes(ext)) return { Icon: FileSpreadsheet, color: "#1D6F42" };
  if (["doc", "docx", "odt", "rtf", "txt", "md"].includes(ext)) return { Icon: FileText, color: "#2B579A" };
  if (["ppt", "pptx", "odp", "key"].includes(ext)) return { Icon: Presentation, color: "#C43E1C" };
  if (ext === "pdf") return { Icon: FileType2, color: "#B30B00" };
  if (["zip", "rar", "7z", "tar", "gz"].includes(ext)) return { Icon: FileArchive, color: "#7A5C00" };
  if (["jpg", "jpeg", "png", "webp", "gif", "heic"].includes(ext)) return { Icon: ImageIcon, color: "#0a3d1f" };
  return { Icon: FileIcon, color: "#4b5563" };
}

/* ── Admin: add / remove attachments ─────────────────────────────── */
export function AttachmentsInput({ label, value, onChange, hint }: { label: string; value?: Attachment[]; onChange: (v: Attachment[]) => void; hint?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string>();
  const list = value ?? [];

  async function add(files?: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setErr(undefined);
    const added: Attachment[] = [];
    const errors: string[] = [];
    for (const f of Array.from(files)) {
      try { added.push(await storeDocument(f)); } catch (e) { errors.push(e instanceof Error ? e.message : `Could not attach ${f.name}`); }
    }
    if (added.length) onChange([...list, ...added]);
    if (errors.length) setErr(errors.join(" "));
    setBusy(false);
    if (ref.current) ref.current.value = "";
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span className="label">{label}</span>
      <div
        className="rounded-[var(--radius)] border-2 border-dashed border-line bg-cream p-3 transition-colors hover:border-mid"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); void add(e.dataTransfer.files); }}
      >
        {list.length > 0 && (
          <ul className="mb-3 space-y-1.5">
            {list.map((a, i) => {
              const { Icon, color } = iconFor(a.name);
              return (
                <li key={a.ref} className="flex items-center gap-2.5 rounded border border-line bg-white px-3 py-2 font-sans text-sm">
                  <Icon size={18} style={{ color }} className="shrink-0" />
                  <span className="min-w-0 flex-1 truncate" title={a.name}>{a.name}</span>
                  <span className="shrink-0 text-xs text-ink-soft">{formatBytes(a.size)}</span>
                  <button type="button" aria-label={`Remove ${a.name}`} onClick={() => onChange(list.filter((_, j) => j !== i))} className="rounded p-1 text-ink-soft hover:bg-danger/10 hover:text-danger"><Trash2 size={14} /></button>
                </li>
              );
            })}
          </ul>
        )}
        <button type="button" onClick={() => ref.current?.click()} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded border border-line bg-white px-3 py-2.5 font-sans text-xs font-semibold text-deep hover:border-mid disabled:opacity-60">
          {busy ? <LoaderCircle size={15} className="animate-spin" /> : <UploadCloud size={15} />} {list.length ? "Add more files" : "Attach files — click or drop here"}
        </button>
        <input ref={ref} type="file" multiple className="hidden" onChange={(e) => void add(e.target.files)} />
      </div>
      <p className="font-sans text-xs text-ink-soft">{hint ?? `Optional. Any document — PDF, Word, Excel, CSV, PowerPoint, ZIP, images — up to ${MAX_DOC_MB} MB each.`}</p>
      {err && <p role="alert" className="font-sans text-xs text-danger">{err}</p>}
    </div>
  );
}

/* ── Public: download list ───────────────────────────────────────── */
function AttachmentLink({ a, dark }: { a: Attachment; dark?: boolean }) {
  const url = useMediaUrl(a.ref);
  const { Icon, color } = iconFor(a.name);
  const ext = a.name.split(".").pop()?.toUpperCase();
  const body = (
    <>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded" style={{ background: `${color}14`, color }}><Icon size={18} /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[0.85rem] font-semibold" title={a.name}>{a.name}</span>
        <span className={cn("block text-[0.72rem]", dark ? "text-white/60" : "text-[#65676b]")}>{ext} · {formatBytes(a.size)}</span>
      </span>
      {url ? <Download size={16} className="shrink-0 opacity-70" /> : <LoaderCircle size={15} className="shrink-0 animate-spin opacity-50" />}
    </>
  );
  const cls = cn("flex items-center gap-3 rounded-lg border px-3 py-2 font-sans transition", dark ? "border-white/15 bg-white/5 text-white hover:bg-white/10" : "border-[#dadde1] bg-[#f7f8fa] text-[#050505] hover:bg-[#eef0f3]");
  return url ? <a href={url} download={a.name} className={cls}>{body}</a> : <div className={cls}>{body}</div>;
}

export function AttachmentList({ items, className, dark }: { items?: Attachment[]; className?: string; dark?: boolean }) {
  if (!items?.length) return null;
  return (
    <div className={cn("space-y-1.5", className)}>
      <p className={cn("flex items-center gap-1.5 font-sans text-[0.7rem] font-semibold uppercase tracking-wider", dark ? "text-white/60" : "text-[#65676b]")}><Paperclip size={12} /> {items.length === 1 ? t("1 attachment") : `${items.length} ${t("attachments")}`}</p>
      {items.map((a) => <AttachmentLink key={a.ref} a={a} dark={dark} />)}
    </div>
  );
}
