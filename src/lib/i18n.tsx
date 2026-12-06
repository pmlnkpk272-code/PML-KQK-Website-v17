"use client";
/**
 * Bilingual (English / اردو) support.
 *
 * - UI strings: `t("English text")` looks the text up in the Urdu dictionary
 *   (src/lib/i18n-ur.ts) and falls back to English when no translation exists.
 * - Content: every record may carry `i18n.ur` with Urdu versions of its fields.
 *   `localize(record, lang)` deep-merges those over the English values, so any
 *   field without an Urdu translation simply shows in English.
 * - The active language is chosen by the visitor, saved in localStorage, and
 *   applied to <html lang dir>. Changing it re-mounts the public tree.
 */
import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";
import { UR, UR_FIELD } from "./i18n-ur";

export type Lang = "en" | "ur";
const KEY = "pmlkqk:lang";
const listeners = new Set<() => void>();

/** Language used by `t()` for the render in progress (set by the provider before its children render). */
let activeLang: Lang = "en";
export const getActiveLang = () => activeLang;
/** Admin is English-only: call at the top of its render. */
export const forceEnglish = () => {
  activeLang = "en";
};

function readStored(): Lang {
  try {
    return localStorage.getItem(KEY) === "ur" ? "ur" : "en";
  } catch {
    return "en";
  }
}
let snapshot: Lang | null = null;
export function setLang(lang: Lang) {
  try {
    localStorage.setItem(KEY, lang);
  } catch {
    /* ignore */
  }
  snapshot = lang;
  listeners.forEach((l) => l());
}
function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      snapshot = null;
      cb();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useStoredLang(): Lang {
  return useSyncExternalStore(
    subscribe,
    () => (snapshot ??= readStored()),
    () => "en",
  );
}

/** Translate a UI string (English text is the key). */
export function t(en: string, lang: Lang = activeLang): string {
  if (lang !== "ur") return en;
  const hit = UR[en];
  if (hit) return hit;
  const req = en.match(/^(.+?) is required(?: \(min (\d+) characters\))?\.$/);
  if (req) return `${UR_FIELD[req[1]] ?? UR[req[1]] ?? req[1]} درکار ہے${req[2] ? ` (کم از کم ${req[2]} حروف)` : ""}۔`;
  return en;
}

/* ── Content localisation ───────────────────────────────────────── */
type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);

function merge(base: unknown, over: unknown): unknown {
  if (over === undefined || over === null) return base;
  if (typeof over === "string") return over.trim() ? over : base;
  if (Array.isArray(base) && (Array.isArray(over) || isObj(over))) {
    const o = over as Obj | unknown[];
    return base.map((item, i) => merge(item, (o as Record<number, unknown>)[i]));
  }
  if (isObj(base) && isObj(over)) {
    const out: Obj = { ...base };
    for (const k of Object.keys(over)) out[k] = merge(base[k], over[k]);
    return out;
  }
  return base;
}

/** Overlay a record's Urdu translations (record.i18n.ur) when the language is Urdu. */
export function localize<T>(record: T, lang: Lang = activeLang): T {
  if (lang !== "ur" || !isObj(record)) return record;
  const ur = (record as Obj).i18n as { ur?: unknown } | undefined;
  if (!ur?.ur) return record;
  return merge(record, ur.ur) as T;
}
export const localizeAll = <T,>(list: T[], lang: Lang = activeLang) => (lang === "ur" ? list.map((x) => localize(x, lang)) : list);

/* ── Provider ───────────────────────────────────────────────────── */
const LangCtx = createContext<Lang>("en");
export const useLang = () => useContext(LangCtx);

export function LanguageProvider({ children, lang: forced }: { children: ReactNode; lang?: Lang }) {
  const stored = useStoredLang();
  const lang = forced ?? stored;
  activeLang = lang; // children render after this line in the same pass
  useEffect(() => {
    if (forced) return;
    const html = document.documentElement;
    html.lang = lang === "ur" ? "ur" : "en";
    html.dir = lang === "ur" ? "rtl" : "ltr";
    return () => {
      html.lang = "en";
      html.dir = "ltr";
    };
  }, [lang, forced]);
  return (
    <LangCtx.Provider value={lang}>
      <div key={lang} lang={lang} dir={lang === "ur" ? "rtl" : "ltr"} className={lang === "ur" ? "lang-ur" : "lang-en"}>
        {children}
      </div>
    </LangCtx.Provider>
  );
}

/** Render a subtree in a given language (used for admin previews). */
export function LangScope({ lang, children }: { lang: Lang; children: ReactNode }) {
  const prev = activeLang;
  activeLang = lang;
  useEffect(() => {
    activeLang = prev;
  });
  return (
    <LangCtx.Provider value={lang}>
      <div key={lang} lang={lang} dir={lang === "ur" ? "rtl" : "ltr"} className={lang === "ur" ? "lang-ur" : "lang-en"}>
        {children}
      </div>
    </LangCtx.Provider>
  );
}

export function LanguageToggle({ className }: { className?: string }) {
  const lang = useLang();
  return (
    <div role="group" aria-label="Language / زبان" className={`inline-flex overflow-hidden rounded-full border border-gold/50 text-[0.72rem] font-semibold ${className ?? ""}`}>
      <button type="button" aria-pressed={lang === "en"} onClick={() => setLang("en")} className={`px-2.5 py-1 font-sans ${lang === "en" ? "bg-gold text-deep" : "text-gold-light hover:text-white"}`} lang="en">
        EN
      </button>
      <button type="button" aria-pressed={lang === "ur"} onClick={() => setLang("ur")} className={`px-2.5 py-0.5 font-urdu leading-[1.9] ${lang === "ur" ? "bg-gold text-deep" : "text-gold-light hover:text-white"}`} lang="ur">
        اردو
      </button>
    </div>
  );
}
