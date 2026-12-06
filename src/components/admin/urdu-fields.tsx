"use client";

import { Languages } from "lucide-react";
import { cn } from "@/lib/utils";

export interface UrduField {
  /** dot path inside the record, e.g. "hero.heading" or "points" or "heritage.0.name" */
  path: string;
  label: string;
  multiline?: boolean;
  /** string[] field edited as one item per line */
  list?: boolean;
}

export function getPath(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), obj);
}

export function setPath<T>(obj: T, path: string, value: unknown): T {
  const [head, ...rest] = path.split(".");
  const isIndex = /^\d+$/.test(head);
  const src = (obj ?? (isIndex ? [] : {})) as Record<string, unknown> | unknown[];
  const copy: Record<string, unknown> | unknown[] = Array.isArray(src) ? [...src] : { ...src };
  const next = rest.length ? setPath((copy as Record<string, unknown>)[head], rest.join("."), value) : value;
  (copy as Record<string, unknown>)[head] = next;
  return copy as T;
}

/**
 * Edits `i18n.ur` of a record. Shows the English text as a reference under each field;
 * empty Urdu fields fall back to English on the website.
 */
export function UrduFields<T extends { i18n?: { ur?: Record<string, unknown> } }>({
  record, fields, onChange, columns = 1,
}: {
  record: T;
  fields: UrduField[];
  onChange: (next: T) => void;
  columns?: 1 | 2;
}) {
  const ur = record.i18n?.ur ?? {};
  const update = (path: string, value: unknown) => onChange({ ...record, i18n: { ...record.i18n, ur: setPath(ur, path, value) } });
  const filled = fields.filter((f) => {
    const v = getPath(ur, f.path);
    return Array.isArray(v) ? v.some(Boolean) : typeof v === "string" && v.trim();
  }).length;

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3 rounded-md border border-gold/40 bg-gold-pale/50 px-4 py-2.5">
        <p className="flex items-center gap-2 text-xs text-ink-mid"><Languages size={15} className="text-gold" /> Urdu version — empty fields show the English text on the website.</p>
        <span className="shrink-0 rounded-full bg-deep px-2 py-0.5 text-[0.65rem] font-semibold text-gold-light">{filled}/{fields.length} translated</span>
      </div>
      <div className={cn("grid gap-4", columns === 2 && "sm:grid-cols-2")}>
        {fields.map((f) => {
          const en = getPath(record, f.path);
          const enText = Array.isArray(en) ? en.join("\n") : typeof en === "string" ? en : "";
          const cur = getPath(ur, f.path);
          const value = Array.isArray(cur) ? cur.join("\n") : typeof cur === "string" ? cur : "";
          const id = `ur-${f.path}`;
          return (
            <div key={f.path} className={cn("flex flex-col gap-1.5", (f.multiline || f.list) && columns === 2 && "sm:col-span-2")}>
              <label htmlFor={id} className="label flex items-center justify-between">
                <span>{f.label} <span className="font-urdu text-gold">· اردو</span></span>
              </label>
              {f.multiline || f.list ? (
                <textarea
                  id={id}
                  dir="rtl"
                  lang="ur"
                  rows={f.list ? Math.max(3, (Array.isArray(en) ? en.length : 3) + 1) : Math.min(10, Math.max(3, Math.ceil(enText.length / 90)))}
                  className="input font-urdu !text-base !leading-[2.1]"
                  value={value}
                  placeholder={f.list ? "ایک سطر میں ایک نکتہ" : ""}
                  onChange={(e) => update(f.path, f.list ? e.target.value.split("\n") : e.target.value)}
                />
              ) : (
                <input id={id} dir="rtl" lang="ur" className="input font-urdu !text-base !leading-[2]" value={value} onChange={(e) => update(f.path, e.target.value)} />
              )}
              {enText && <p className="line-clamp-2 text-[0.7rem] text-ink-soft" dir="ltr"><span className="font-semibold">EN:</span> {enText}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function LangTabs({ value, onChange }: { value: "en" | "ur"; onChange: (v: "en" | "ur") => void }) {
  return (
    <div role="tablist" aria-label="Content language" className="inline-flex overflow-hidden rounded-full border border-line bg-white text-xs font-semibold">
      <button type="button" role="tab" aria-selected={value === "en"} onClick={() => onChange("en")} className={cn("px-4 py-1.5", value === "en" ? "bg-deep text-gold-light" : "text-deep hover:bg-cream")}>English</button>
      <button type="button" role="tab" aria-selected={value === "ur"} onClick={() => onChange("ur")} className={cn("px-4 py-1 font-urdu leading-[1.9]", value === "ur" ? "bg-deep text-gold-light" : "text-deep hover:bg-cream")}>اردو</button>
    </div>
  );
}
