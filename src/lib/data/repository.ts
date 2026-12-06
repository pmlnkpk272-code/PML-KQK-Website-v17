/**
 * Repositories: the only place that mutates content. In the admin dashboard every change
 * is saved to the server database by ./sync.
 */
import type {
  ActivityEntry,
  BaseEntity,
  CollectionName,
  Collections,
  PublishStatus,
  SingletonName,
  Singletons,
} from "./types";
import { store } from "./store";
import { validators, type FieldErrors } from "./validation";
import { nowIso, uid } from "@/lib/utils";

export type Result<T> = { ok: true; data: T } | { ok: false; errors: FieldErrors; message: string };

type Item<K extends CollectionName> = Collections[K][number];
type NewInput<K extends CollectionName> = Omit<Item<K>, "id" | "createdAt" | "updatedAt"> & { id?: string };

const LABEL_FIELDS = ["title", "name", "fullName", "subject", "label"];
const labelOf = (o: object) => {
  for (const f of LABEL_FIELDS) if (f in o && typeof (o as Record<string, unknown>)[f] === "string") return (o as Record<string, string>)[f];
  return "item";
};

function fail<T>(errors: FieldErrors, message = "Please fix the highlighted fields."): Result<T> {
  return { ok: false, errors, message };
}

function persist<K extends CollectionName>(name: K, next: Collections[K]): string | null {
  try {
    store.set(name, next as never);
    return null;
  } catch (e) {
    return e instanceof Error ? e.message : "Could not save changes.";
  }
}

export function logActivity(action: string, entity: string, label: string) {
  const entry: ActivityEntry = { id: uid("act_"), at: nowIso(), action, entity, label };
  const list = [entry, ...store.get("activity")].slice(0, 80);
  try {
    store.set("activity", list);
  } catch {
    /* activity is best-effort */
  }
}


export function createRepository<K extends CollectionName>(name: K, entity: string) {
  const validate = validators[name] as (x: Partial<Item<K>>) => FieldErrors;
  const all = () => store.get(name) as Item<K>[];

  return {
    name,
    list: all,
    get: (id: string) => all().find((x) => x.id === id),

    validate,

    create(input: NewInput<K>, opts: { log?: boolean } = {}): Result<Item<K>> {
      const errors = validate(input as Partial<Item<K>>);
      if (Object.keys(errors).length) return fail(errors);
      const t = nowIso();
      const item = { ...input, id: input.id || uid(name.slice(0, 3) + "_"), createdAt: t, updatedAt: t } as Item<K>;
      const err = persist(name, [...all(), item] as Collections[K]);
      if (err) return fail({}, err);
      if (opts.log !== false) logActivity("created", entity, labelOf(item));
      return { ok: true, data: item };
    },

    update(id: string, patch: Partial<Item<K>>, opts: { log?: string | false } = {}): Result<Item<K>> {
      const current = all().find((x) => x.id === id);
      if (!current) return fail({}, `${entity} not found.`);
      const next = { ...current, ...patch, id, updatedAt: nowIso() } as Item<K>;
      const errors = validate(next);
      if (Object.keys(errors).length) return fail(errors);
      const err = persist(name, all().map((x) => (x.id === id ? next : x)) as Collections[K]);
      if (err) return fail({}, err);
      if (opts.log !== false) logActivity(opts.log || "updated", entity, labelOf(next));
      // free replaced blobs
      return { ok: true, data: next };
    },

    remove(id: string): Result<true> {
      const current = all().find((x) => x.id === id);
      if (!current) return fail({}, `${entity} not found.`);
      const err = persist(name, all().filter((x) => x.id !== id) as Collections[K]);
      if (err) return fail({}, err);
      logActivity("deleted", entity, labelOf(current));
      return { ok: true, data: true };
    },

    setStatus(id: string, status: PublishStatus) {
      return this.update(id, { status } as unknown as Partial<Item<K>>, { log: status });
    },

    /** Persist a new display order from an ordered list of ids. */
    reorder(ids: string[]): Result<true> {
      const pos = new Map(ids.map((id, i) => [id, i + 1]));
      const next = all().map((x) => (pos.has(x.id) ? { ...x, order: pos.get(x.id) } : x));
      const err = persist(name, next as Collections[K]);
      if (err) return fail({}, err);
      logActivity("reordered", entity, `${ids.length} items`);
      return { ok: true, data: true };
    },

    nextOrder() {
      return all().reduce((m, x) => Math.max(m, (x as unknown as { order?: number }).order ?? 0), 0) + 1;
    },
  };
}

export const repos = {
  leaders: createRepository("leaders", "Leader"),
  history: createRepository("history", "History event"),
  news: createRepository("news", "Article"),
  media: createRepository("media", "Media item"),
  social: createRepository("social", "Social post"),
  applications: createRepository("applications", "Application"),
  messages: createRepository("messages", "Message"),
  policies: createRepository("policies", "Policy"),
  publications: createRepository("publications", "Publication"),
  wings: createRepository("wings", "Wing"),
  talent: createRepository("talent", "Talent profile"),
};

/* ── Singletons (settings, page copy, admin profile) ────────────── */
export function getSingleton<K extends SingletonName>(key: K): Singletons[K] {
  return store.get(key);
}

export function saveSingleton<K extends SingletonName>(key: K, value: Singletons[K], label: string): Result<Singletons[K]> {
  const next = { ...value, ...("updatedAt" in (value as object) ? { updatedAt: nowIso() } : {}) } as Singletons[K];
  try {
    store.set(key, next as never);
  } catch (e) {
    return fail({}, e instanceof Error ? e.message : "Could not save changes.");
  }
  logActivity("updated", label, label);
  return { ok: true, data: next };
}

export type Repo<K extends CollectionName> = ReturnType<typeof createRepository<K>>;
export type { BaseEntity };
