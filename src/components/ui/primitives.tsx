"use client";

import { forwardRef, useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import Link from "next/link";
import { LoaderCircle, Inbox } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PublishStatus, ApplicationStatus } from "@/lib/data/types";
import { t } from "@/lib/i18n";

/* ── Button ─────────────────────────────────────────────────────── */
type Variant = "primary" | "gold" | "outline" | "ghost" | "danger" | "light";
type Size = "sm" | "md" | "lg";
const variants: Record<Variant, string> = {
  primary: "bg-gradient-to-br from-mid to-deep text-white shadow-[0_4px_16px_rgba(10,61,31,.35)] hover:shadow-[0_8px_24px_rgba(10,61,31,.45)] hover:-translate-y-px",
  gold: "bg-gold text-deep hover:bg-gold-light shadow-[0_6px_20px_-6px_rgba(200,153,58,.7)] hover:-translate-y-px",
  outline: "border border-line bg-white text-deep hover:border-mid hover:bg-cream",
  ghost: "text-deep hover:bg-gold-pale/60",
  danger: "bg-[#9b2c2c] text-white hover:bg-[#7b1c1c]",
  light: "border border-white/40 text-white hover:bg-white/10 backdrop-blur-sm",
};
const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-[0.8rem] gap-1.5",
  md: "h-10 px-4 text-[0.88rem] gap-2",
  lg: "h-12 px-7 text-[0.95rem] gap-2.5",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
}
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading, icon, className, children, disabled, type = "button", ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center rounded-[var(--radius)] font-sans font-semibold tracking-wide transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0 whitespace-nowrap",
        variants[variant],
        sizes[size],
        className,
      )}
      {...rest}
    >
      {loading ? <LoaderCircle className="animate-spin" size={16} aria-hidden /> : icon}
      {children}
    </button>
  );
});

export function ButtonLink({ href, variant = "primary", size = "md", className, children, icon, external }: { href: string; variant?: Variant; size?: Size; className?: string; children: ReactNode; icon?: ReactNode; external?: boolean }) {
  const cls = cn(
    "inline-flex items-center justify-center rounded-[var(--radius)] font-sans font-semibold tracking-wide transition-all duration-200 whitespace-nowrap",
    variants[variant],
    sizes[size],
    className,
  );
  if (external)
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
        {children}
        {icon}
      </a>
    );
  return (
    <Link href={href} className={cls}>
      {children}
      {icon}
    </Link>
  );
}

/* ── Form fields ────────────────────────────────────────────────── */
interface FieldShell {
  label?: string;
  required?: boolean;
  error?: string;
  hint?: string;
  className?: string;
}
function Shell({ id, label, required, error, hint, className, children }: FieldShell & { id: string; children: ReactNode }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label && (
        <label htmlFor={id} className="label">
          {label}
          {required && <span className="ml-0.5 text-danger">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-err`} role="alert" className="font-sans text-[0.75rem] text-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="font-sans text-[0.72rem] text-ink-soft">{hint}</p>
      ) : null}
    </div>
  );
}

export function TextField({ label, required, error, hint, className, ...rest }: FieldShell & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <Shell id={id} {...{ label, required, error, hint, className }}>
      <input id={id} className="input" aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} required={required} {...rest} />
    </Shell>
  );
}
export function TextArea({ label, required, error, hint, className, ...rest }: FieldShell & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <Shell id={id} {...{ label, required, error, hint, className }}>
      <textarea id={id} className="input" aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} required={required} {...rest} />
    </Shell>
  );
}
export function SelectField({
  label, required, error, hint, className, options, placeholder, ...rest
}: FieldShell & SelectHTMLAttributes<HTMLSelectElement> & { options: (string | { value: string; label: string })[]; placeholder?: string }) {
  const id = useId();
  return (
    <Shell id={id} {...{ label, required, error, hint, className }}>
      <select id={id} className="input cursor-pointer" aria-invalid={!!error} required={required} {...rest}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => {
          const v = typeof o === "string" ? { value: o, label: o } : o;
          return (
            <option key={v.value} value={v.value}>
              {v.label}
            </option>
          );
        })}
      </select>
    </Shell>
  );
}

export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn("relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50", checked ? "bg-mid" : "bg-[#cfcfcf]")}
    >
      <span className={cn("inline-block h-4.5 w-4.5 rounded-full bg-white shadow transition-transform", checked ? "translate-x-5.5" : "translate-x-1")} />
    </button>
  );
}

/* ── Badges ─────────────────────────────────────────────────────── */
const statusStyle: Record<PublishStatus | ApplicationStatus, string> = {
  published: "bg-[#eafaf1] text-[#1e8449] border-[#27ae60]/40",
  approved: "bg-[#eafaf1] text-[#1e8449] border-[#27ae60]/40",
  draft: "bg-[#fef9e7] text-[#7d6608] border-[#f1c40f]/50",
  pending: "bg-[#fef9e7] text-[#7d6608] border-[#f1c40f]/50",
  unpublished: "bg-[#f1f1f1] text-[#555] border-[#ccc]",
  archived: "bg-[#eef1f6] text-[#4a5568] border-[#a0aec0]/50",
  rejected: "bg-[#fdf2f2] text-[#922b21] border-[#e74c3c]/40",
};
export function StatusBadge({ status }: { status: PublishStatus | ApplicationStatus }) {
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 font-sans text-[0.7rem] font-semibold capitalize tracking-wide", statusStyle[status])}>
      {t(status)}
    </span>
  );
}

export function Pill({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full bg-gold-pale px-2.5 py-0.5 font-sans text-[0.7rem] font-semibold uppercase tracking-wider text-deep", className)}>{children}</span>;
}

/* ── States ─────────────────────────────────────────────────────── */
export function EmptyState({ title, text, action, icon }: { title: string; text?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[var(--radius)] border border-dashed border-line bg-white/60 px-6 py-14 text-center">
      <div className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-gold-pale text-deep">{icon ?? <Inbox size={22} />}</div>
      <h3 className="font-display text-lg text-deep">{title}</h3>
      {text && <p className="mt-1 max-w-sm font-sans text-sm text-ink-soft">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Spinner({ label = t("Loading…") }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-10 font-sans text-sm text-ink-soft">
      <LoaderCircle className="animate-spin text-mid" size={18} aria-hidden /> {label}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-shimmer rounded bg-[linear-gradient(90deg,#efe9da_25%,#f8f4ea_50%,#efe9da_75%)] bg-[length:200%_100%]", className)} />;
}

/* ── Pagination ─────────────────────────────────────────────────── */
export function Pagination({ page, pages, onChange }: { page: number; pages: number; onChange: (p: number) => void }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label={t("Pagination")} className="mt-10 flex items-center justify-center gap-1.5 font-sans">
      <button className="h-9 rounded border border-line bg-white px-3 text-sm disabled:opacity-40" disabled={page === 1} onClick={() => onChange(page - 1)}>
        {t("Previous")}
      </button>
      {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
        <button
          key={p}
          aria-current={p === page ? "page" : undefined}
          onClick={() => onChange(p)}
          className={cn("h-9 w-9 rounded border text-sm", p === page ? "border-deep bg-deep text-gold-light" : "border-line bg-white hover:border-mid")}
        >
          {p}
        </button>
      ))}
      <button className="h-9 rounded border border-line bg-white px-3 text-sm disabled:opacity-40" disabled={page === pages} onClick={() => onChange(page + 1)}>
        {t("Next")}
      </button>
    </nav>
  );
}
