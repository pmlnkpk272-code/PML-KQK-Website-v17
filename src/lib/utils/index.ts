import { clsx, type ClassValue } from "clsx";
import { getActiveLang } from "@/lib/i18n";

const currentLang = () => (typeof window === "undefined" ? "en" : getActiveLang());

export const cn = (...v: ClassValue[]) => clsx(v);

export const uid = (prefix = "") =>
  prefix + (typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID().replace(/-/g, "").slice(0, 16)
    : Math.random().toString(36).slice(2) + Date.now().toString(36));

export const nowIso = () => new Date().toISOString();

export function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }, lang: "en" | "ur" = currentLang()) {
  if (!iso) return "";
  if (/^\d{4}$/.test(iso)) return iso;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString(lang === "ur" ? "ur-PK" : "en-GB", opts);
}

export function yearOf(iso: string) {
  if (/^\d{4}/.test(iso)) return iso.slice(0, 4);
  return iso;
}

/** Unsplash CDN helper (photos chosen for the demo seed). */
export const unsplash = (id: string, w = 1600, q = 78) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=${q}`;

/** Extract a YouTube video id from any common URL form. */
export function youtubeId(url?: string) {
  if (!url) return null;
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : null;
}

export const isSafeUrl = (url?: string) => !!url && /^(https?:|mailto:|tel:)/i.test(url.trim());
/** A safe external URL or a path on this site such as /docs/file.pdf. */
export const isSafeLink = (url?: string) => isSafeUrl(url) || (!!url && /^\/(?!\/)[\w\-./%]+$/.test(url.trim()));

export function truncate(s: string, n: number) {
  return s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s;
}

export function initials(name: string) {
  const words = name.replace(/[^\p{L}\s]/gu, "").split(/\s+/).filter(Boolean);
  const latin = words.every((w) => /^[A-Za-z]/.test(w));
  const out = latin ? words.slice(0, 2).map((p) => p[0]!.toUpperCase()).join("") : words.slice(0, 2).map((p) => p[0]).join(" ");
  return out || "PM";
}

/** Escape a value for CSV. */
export function csvCell(v: unknown) {
  const s = String(v ?? "");
  // neutralise spreadsheet formula injection
  const safe = /^[=+\-@]/.test(s) ? "'" + s : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function downloadText(filename: string, text: string, mime = "text/csv;charset=utf-8") {
  const blob = new Blob(["﻿" + text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
