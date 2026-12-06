/**
 * Client-side content cache, backed by the server database.
 *
 * - The public site is primed with the published content the server rendered the page with.
 * - The admin dashboard is primed with everything (drafts, applications, messages…) after sign-in,
 *   and every change is saved to the server in the background (see ./sync). If the server refuses a
 *   change, the dashboard reloads the server's copy so the screen never shows unsaved data as saved.
 *
 * Nothing is kept in the visitor's browser storage any more: every visitor sees the same live data.
 */
import type { CollectionName, Collections, SingletonName, Singletons } from "./types";

type Key = CollectionName | SingletonName;
export type DataMap = Collections & Singletons;
type Listener = () => void;
export type ChangeHook = (key: Key, prev: unknown, next: unknown) => void;

export const COLLECTION_KEYS: CollectionName[] = ["leaders", "history", "news", "media", "social", "applications", "messages", "activity", "policies", "publications", "wings", "talent"];

const EMPTY_ARRAY: never[] = [];
const isCollection = (k: Key): k is CollectionName => (COLLECTION_KEYS as string[]).includes(k);

class ContentStore {
  private cache = new Map<Key, unknown>();
  private listeners = new Map<Key, Set<Listener>>();
  private onChange: ChangeHook | null = null;

  /** Load a snapshot from the server. Keys not in the snapshot keep their current value. */
  prime(snapshot: Partial<DataMap>) {
    for (const [k, v] of Object.entries(snapshot)) if (v !== undefined) this.cache.set(k as Key, v);
    for (const k of Object.keys(snapshot)) this.emit(k as Key);
  }

  has(key: Key) {
    return this.cache.has(key);
  }

  get<K extends Key>(key: K): DataMap[K] {
    if (this.cache.has(key)) return this.cache.get(key) as DataMap[K];
    return (isCollection(key) ? EMPTY_ARRAY : undefined) as unknown as DataMap[K];
  }

  /** Change a value; in the admin dashboard the change is then saved to the server. */
  set<K extends Key>(key: K, value: DataMap[K]) {
    const prev = this.cache.get(key);
    this.cache.set(key, value);
    this.emit(key);
    this.onChange?.(key, prev, value);
  }

  /** The admin dashboard registers the server sync here. */
  setChangeHook(fn: ChangeHook | null) {
    this.onChange = fn;
  }

  subscribe(key: Key, fn: Listener) {
    if (!this.listeners.has(key)) this.listeners.set(key, new Set());
    this.listeners.get(key)!.add(fn);
    return () => this.listeners.get(key)!.delete(fn);
  }

  private emit(key: Key) {
    this.listeners.get(key)?.forEach((l) => l());
  }
}

export const store = new ContentStore();
