/**
 * Saves dashboard changes to the server.
 *
 * Repositories update the local cache straight away (so the screen feels instant) and this module
 * sends the difference to the server in the background, one request at a time per collection.
 * If the server rejects a change, the dashboard reloads the server's copy and shows the reason.
 */
import { api, ApiError } from "@/lib/api/client";
import { COLLECTION_KEYS, store, type DataMap } from "./store";

type Key = keyof DataMap;
type Entity = { id: string } & Record<string, unknown>;

const PRIVATE_FIELDS: Record<string, string[]> = {
  applications: ["id", "status", "notes", "membershipNo", "reviewedAt"],
  messages: ["id", "read"],
  talent: ["id", "status"],
};

let pending = 0;
const listeners = new Set<(n: number) => void>();
const setPending = (d: number) => { pending += d; listeners.forEach((l) => l(pending)); };
export const subscribePending = (fn: (n: number) => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const pendingSaves = () => pending;

let onError: (message: string) => void = () => {};
const chains = new Map<string, Promise<unknown>>();

function enqueue(key: string, job: () => Promise<unknown>) {
  setPending(1);
  const run = (chains.get(key) ?? Promise.resolve()).catch(() => {}).then(job);
  chains.set(key, run);
  run
    .catch(async (e) => {
      onError(e instanceof ApiError ? e.message : "A change could not be saved. Please try again.");
      await reloadAdminData().catch(() => {});
    })
    .finally(() => setPending(-1));
}

function diff(prev: Entity[] = [], next: Entity[] = []) {
  const before = new Map(prev.map((x) => [x.id, JSON.stringify(x)]));
  const upsert = next.filter((x) => before.get(x.id) !== JSON.stringify(x));
  const ids = new Set(next.map((x) => x.id));
  const del = prev.filter((x) => !ids.has(x.id)).map((x) => x.id);
  return { upsert, delete: del };
}

function onChange(key: Key, prev: unknown, next: unknown) {
  if (key === "activity") return; // the server keeps the activity log itself
  if ((COLLECTION_KEYS as string[]).includes(key)) {
    const d = diff(prev as Entity[], next as Entity[]);
    if (!d.upsert.length && !d.delete.length) return;
    const fields = PRIVATE_FIELDS[key];
    const upsert = fields ? d.upsert.map((x) => Object.fromEntries(fields.filter((f) => f in x).map((f) => [f, x[f]]))) : d.upsert;
    enqueue(key, () => api.post("/api/v1/admin/sync", { key, upsert, delete: d.delete }));
    return;
  }
  if (key === "settings" || key === "pages") {
    enqueue(key, () => api.put("/api/v1/admin/singleton", { key, data: next }));
    return;
  }
  if (key === "profile") {
    const p = next as DataMap["profile"];
    enqueue(key, () => api.patch("/api/v1/admin/profile", { displayName: p.displayName, email: p.email, theme: p.theme, prefs: p.prefs }));
  }
}

/** Loads everything the dashboard needs from the server into the local cache. */
export async function reloadAdminData() {
  const snap = await api.get<Partial<DataMap>>("/api/v1/admin/snapshot");
  store.prime(snap);
  return snap;
}

/** Called once by the admin shell after sign-in. */
export function startAdminSync(errorHandler: (message: string) => void) {
  onError = errorHandler;
  store.setChangeHook(onChange);
  const warn = (e: BeforeUnloadEvent) => { if (pending > 0) { e.preventDefault(); e.returnValue = ""; } };
  window.addEventListener("beforeunload", warn);
  return () => { store.setChangeHook(null); window.removeEventListener("beforeunload", warn); };
}
