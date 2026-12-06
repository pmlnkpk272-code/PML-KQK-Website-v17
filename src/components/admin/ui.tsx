"use client";

import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function PageHeader({ title, text, actions, eyebrow }: { title: string; text?: string; actions?: ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-7 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
        <h1 className="font-display text-[1.75rem] font-bold leading-tight text-[var(--a-heading)]">{title}</h1>
        {text && <p className="mt-1 max-w-2xl font-sans text-sm text-[var(--a-muted)]">{text}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, actions, children, className, bodyClass }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={cn("rounded-lg border border-[var(--a-border)] bg-[var(--a-surface)] shadow-sm", className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--a-border)] px-5 py-3.5">
          <h2 className="font-display text-[1.05rem] text-[var(--a-heading)]">{title}</h2>
          {actions}
        </header>
      )}
      <div className={cn("p-5", bodyClass)}>{children}</div>
    </section>
  );
}

export function StatCard({ label, value, icon, tone = "green", hint }: { label: string; value: ReactNode; icon: ReactNode; tone?: "green" | "gold" | "red" | "amber" | "slate"; hint?: string }) {
  const tones = {
    green: "bg-[#eafaf1] text-[#1e8449]",
    gold: "bg-gold-pale text-deep",
    red: "bg-[#fdf2f2] text-[#922b21]",
    amber: "bg-[#fef9e7] text-[#7d6608]",
    slate: "bg-[#eef1f6] text-[#4a5568]",
  };
  return (
    <div className="rounded-lg border border-[var(--a-border)] bg-[var(--a-surface)] p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-sans text-[0.72rem] font-semibold uppercase tracking-wider text-[var(--a-muted)]">{label}</p>
          <p className="mt-1.5 font-display text-3xl font-bold text-[var(--a-heading)]">{value}</p>
        </div>
        <span className={cn("grid h-10 w-10 place-items-center rounded-lg", tones[tone])}>{icon}</span>
      </div>
      {hint && <p className="mt-2 font-sans text-xs text-[var(--a-muted)]">{hint}</p>}
    </div>
  );
}

/** Editable list of strings (principles, values, tags…). */
export function StringListEditor({ label, items, onChange, placeholder }: { label: string; items: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="label">{label}</span>
      {items.map((it, i) => (
        <div key={i} className="flex gap-1.5">
          <input className="input !py-1.5" value={it} placeholder={placeholder} aria-label={`${label} ${i + 1}`} onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))} />
          <IconBtn label="Move up" disabled={i === 0} onClick={() => onChange(swap(items, i, i - 1))}><ArrowUp size={14} /></IconBtn>
          <IconBtn label="Move down" disabled={i === items.length - 1} onClick={() => onChange(swap(items, i, i + 1))}><ArrowDown size={14} /></IconBtn>
          <IconBtn label="Remove" danger onClick={() => onChange(items.filter((_, j) => j !== i))}><Trash2 size={14} /></IconBtn>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...items, ""])} className="inline-flex w-fit items-center gap-1 rounded border border-dashed border-line px-3 py-1.5 font-sans text-xs text-deep hover:border-mid">
        <Plus size={13} /> Add item
      </button>
    </div>
  );
}

export function swap<T>(arr: T[], a: number, b: number) {
  const next = arr.slice();
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}

export function IconBtn({ label, onClick, children, danger, disabled, active }: { label: string; onClick: () => void; children: ReactNode; danger?: boolean; disabled?: boolean; active?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "grid h-8 w-8 shrink-0 place-items-center rounded border transition disabled:cursor-not-allowed disabled:opacity-35",
        danger ? "border-[var(--a-border)] text-[#9b2c2c] hover:border-[#9b2c2c] hover:bg-[#fdf2f2]" : active ? "border-gold bg-gold-pale text-deep" : "border-[var(--a-border)] text-[var(--a-text)] hover:border-mid hover:bg-[var(--a-hover)]",
      )}
    >
      {children}
    </button>
  );
}

export function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warn" }) {
  return (
    <div className={cn("rounded-md border px-4 py-3 font-sans text-[0.8rem] leading-relaxed", tone === "warn" ? "border-[#f1c40f]/60 bg-[#fef9e7] text-[#7d6608]" : "border-gold/40 bg-gold-pale/60 text-ink-mid")}>
      {children}
    </div>
  );
}
