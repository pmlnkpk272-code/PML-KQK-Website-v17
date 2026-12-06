"use client";

import { useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { CollectionName, Collections, Publishable, SingletonName, Singletons } from "./types";
import { store } from "./store";
import { SnapshotContext } from "./provider";
import { peekMediaUrl, resolveMediaUrl } from "@/lib/storage/media";
import { localize, localizeAll, useLang } from "@/lib/i18n";

type Key = CollectionName | SingletonName;

function useStoreKey<K extends Key>(key: K): (Collections & Singletons)[K] {
  const snap = useContext(SnapshotContext)?.data;
  const subscribe = useCallback((cb: () => void) => store.subscribe(key, cb), [key]);
  const fromSnap = () => (snap?.[key] ?? store.get(key)) as (Collections & Singletons)[K];
  return useSyncExternalStore(subscribe, () => (store.has(key) ? store.get(key) : fromSnap()), fromSnap);
}

/** Public counters the server adds to the page (e.g. applications received). */
export const usePublicStats = () => useContext(SnapshotContext)?.stats ?? { applications: 0 };

export const useCollection = <K extends CollectionName>(key: K) => useStoreKey(key);
export const useSettings = () => useStoreKey("settings");
export const usePages = () => useStoreKey("pages");
export const useProfile = () => useStoreKey("profile");

export const byOrder = <T extends { order: number }>(a: T, b: T) => a.order - b.order;

/** Only content marked "published", in display order — what the public sees. */
export function usePublished<K extends CollectionName>(key: K) {
  const all = useStoreKey(key) as unknown as Publishable[];
  return useMemo(
    () => all.filter((x) => x.status === "published").sort(byOrder),
    [all],
  ) as unknown as Collections[K];
}

/** True after the first client render (lets UIs avoid seed→stored flashes). */
export function useHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

/** Resolve a MediaRef (URL, data URL or IndexedDB `media:` ref) to a displayable src. */
export function useMediaUrl(ref?: string) {
  const [url, setUrl] = useState<string | undefined>(() => peekMediaUrl(ref));
  useEffect(() => {
    let alive = true;
    setUrl(peekMediaUrl(ref));
    if (ref)
      resolveMediaUrl(ref)
        .then((u) => alive && setUrl(u))
        .catch(() => alive && setUrl(undefined));
    return () => {
      alive = false;
    };
  }, [ref]);
  return url;
}

export function usePrefersReducedMotion() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

/* ── Localised (public site) variants ───────────────────────────── */
export function usePublishedL<K extends CollectionName>(key: K) {
  const list = usePublished(key);
  const lang = useLang();
  return useMemo(() => localizeAll(list as unknown as object[], lang), [list, lang]) as unknown as Collections[K];
}
export function useSettingsL() {
  const s = useSettings();
  const lang = useLang();
  return useMemo(() => localize(s, lang), [s, lang]);
}
export function usePagesL() {
  const p = usePages();
  const lang = useLang();
  return useMemo(() => localize(p, lang), [p, lang]);
}
