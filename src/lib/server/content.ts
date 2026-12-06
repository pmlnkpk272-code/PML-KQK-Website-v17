import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";
import type { PoolClient } from "pg";
import { hasDatabase, q, tx } from "./db";
import { decryptJSON, encryptJSON, randomId } from "./crypto";
import { HttpError, isId } from "./http";
import { CONTENT_COLLECTIONS, isContentCollection, isPrivateCollection, type ContentCollection } from "./content-keys";
import { toProfile, type AdminRow } from "./auth";
import { validators } from "@/lib/data/validation";
import { seedCollections, seedPages, seedSettings } from "@/lib/data/seed";
import type { Snapshot } from "@/lib/data/provider";
import type { ActivityEntry, Collections, ContactMessage, MembershipApplication, PageContent, SiteSettings, TalentEntry } from "@/lib/data/types";

export const CONTENT_TAG = "pmlkqk-content";

/* ── Safety checks for anything that ends up in src= / href= ───── */
const URL_KEY = /(url|src|image|images|photo|thumbnail|logo|favicon|background|link|href|ref|file|avatar|cover|video|poster)$/i;
const DATA_IMG = /^data:image\/(png|jpe?g|webp|gif);base64,[a-z0-9+/=]+$/i;
export function safeRef(v: string) {
  const s = v.trim();
  if (!s) return true;
  if (/^https?:\/\/[^\s<>"']+$/i.test(s)) return true;
  if (/^(mailto|tel):[^\s<>"']+$/i.test(s)) return true;
  if (/^\/(?!\/)[^\s<>"'\\]*$/.test(s) || /^#[\w-]*$/.test(s)) return true;
  return DATA_IMG.test(s) && s.length < 400_000;
}
/** Walks an object and rejects unsafe links/media, oversized text and odd keys. */
export function assertSafeContent(value: unknown, path = "", depth = 0): void {
  if (depth > 12) throw new HttpError(422, "Content is nested too deeply.");
  if (Array.isArray(value)) {
    if (value.length > 2000) throw new HttpError(422, `Too many entries in ${path || "list"}.`);
    value.forEach((v, i) => assertSafeContent(v, `${path}[${i}]`, depth + 1));
    return;
  }
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      if (k === "__proto__" || k === "constructor" || k === "prototype" || k.length > 80) throw new HttpError(422, "Invalid field name.");
      const bad = () => new HttpError(422, `The link or file in “${k}” is not allowed. Use an https:// address or upload the file.`);
      if (typeof v === "string" && URL_KEY.test(k) && !safeRef(v)) throw bad();
      if (Array.isArray(v) && URL_KEY.test(k) && v.some((x) => typeof x === "string" && !safeRef(x))) throw bad();
      assertSafeContent(v, path ? `${path}.${k}` : k, depth + 1);
    }
    return;
  }
  if (typeof value === "string") {
    if (value.length > 200_000) throw new HttpError(422, `The text in ${path} is too long.`);
    // no script-capable links anywhere, whatever the field is called
    if (/^\s*(javascript|vbscript|file|blob):/i.test(value) || (/^\s*data:/i.test(value) && !DATA_IMG.test(value.trim())))
      throw new HttpError(422, `The value in ${path} is not allowed.`);
  }
}

/* ── Public snapshot (cached; refreshed the moment an admin saves) ─ */
async function loadPublicSnapshot(): Promise<Snapshot> {
  const rows = await q<{ collection: string; data: unknown }>(
    `SELECT collection, data FROM items WHERE collection = ANY($1) AND status = 'published' ORDER BY collection, sort, created_at`,
    [CONTENT_COLLECTIONS as unknown as string[]],
  );
  const data: Record<string, unknown[]> = Object.fromEntries(CONTENT_COLLECTIONS.map((c) => [c, []]));
  for (const r of rows) data[r.collection].push(r.data);
  const singles = await q<{ key: string; data: unknown }>("SELECT key, data FROM singletons WHERE key IN ('settings','pages')");
  const s = Object.fromEntries(singles.map((r) => [r.key, r.data]));
  const n = await q<{ n: string }>("SELECT count(*)::text AS n FROM applications");
  return {
    data: { ...(data as unknown as Partial<Collections>), settings: (s.settings ?? seedSettings) as SiteSettings, pages: (s.pages ?? seedPages) as PageContent },
    stats: { applications: Number(n[0]?.n ?? 0) },
  };
}

const cachedPublic = unstable_cache(loadPublicSnapshot, ["public-snapshot-v16"], { tags: [CONTENT_TAG], revalidate: 3600 });

/** Fallback when no database is configured (local preview only): the built-in content. */
function builtInSnapshot(): Snapshot {
  const pub = (list: unknown[]) => (list as { status?: string }[]).filter((x) => x.status === "published");
  return {
    data: { ...Object.fromEntries(CONTENT_COLLECTIONS.map((c) => [c, pub(seedCollections[c] as unknown[])])), settings: seedSettings, pages: seedPages } as Snapshot["data"],
    stats: { applications: 0 },
  };
}

export async function getPublicSnapshot(): Promise<Snapshot> {
  if (!hasDatabase()) {
    if (process.env.NODE_ENV === "production") console.error("[db] DATABASE_URL is not set — showing built-in content. Connect a Neon database in Vercel.");
    return builtInSnapshot();
  }
  try {
    return await cachedPublic();
  } catch (e) {
    console.error("[db] could not load content", e);
    return builtInSnapshot();
  }
}

export const contentChanged = () => revalidateTag(CONTENT_TAG, { expire: 0 });

/* ── Private records: personal data is encrypted at rest ───────── */
type AppSecret = Omit<MembershipApplication, "id" | "applicationId" | "status" | "createdAt" | "updatedAt" | "photo">;
interface AppRow { id: string; application_id: string; status: string; enc: string; has_photo: boolean; created_at: Date; updated_at: Date }

export function appFromRow(r: AppRow): MembershipApplication {
  const secret = decryptJSON<AppSecret>(r.enc);
  return {
    ...secret,
    id: r.id,
    applicationId: r.application_id,
    status: r.status as MembershipApplication["status"],
    photo: r.has_photo ? `/api/v1/admin/applications/${r.id}/photo` : undefined,
    createdAt: new Date(r.created_at).toISOString(),
    updatedAt: new Date(r.updated_at).toISOString(),
  };
}

const msgFromRow = (r: { id: string; read: boolean; enc: string; created_at: Date; updated_at: Date }): ContactMessage => ({
  ...decryptJSON<Omit<ContactMessage, "id" | "read" | "createdAt" | "updatedAt">>(r.enc),
  id: r.id, read: r.read, createdAt: new Date(r.created_at).toISOString(), updatedAt: new Date(r.updated_at).toISOString(),
});
const talentFromRow = (r: { id: string; status: string; enc: string; created_at: Date; updated_at: Date }): TalentEntry => ({
  ...decryptJSON<Omit<TalentEntry, "id" | "status" | "createdAt" | "updatedAt">>(r.enc),
  id: r.id, status: r.status as TalentEntry["status"], createdAt: new Date(r.created_at).toISOString(), updatedAt: new Date(r.updated_at).toISOString(),
});

/* ── Admin snapshot: everything, for the dashboard ─────────────── */
export async function getAdminSnapshot(admin: AdminRow) {
  const items = await q<{ collection: string; data: unknown }>("SELECT collection, data FROM items ORDER BY collection, sort, created_at");
  const data: Record<string, unknown[]> = Object.fromEntries(CONTENT_COLLECTIONS.map((c) => [c, []]));
  for (const r of items) data[r.collection]?.push(r.data);
  const singles = Object.fromEntries((await q<{ key: string; data: unknown }>("SELECT key, data FROM singletons")).map((r) => [r.key, r.data]));
  const apps = (await q<AppRow>("SELECT id, application_id, status, enc, photo IS NOT NULL AS has_photo, created_at, updated_at FROM applications ORDER BY created_at DESC")).map(appFromRow);
  const messages = (await q<{ id: string; read: boolean; enc: string; created_at: Date; updated_at: Date }>("SELECT * FROM messages ORDER BY created_at DESC")).map(msgFromRow);
  const talent = (await q<{ id: string; status: string; enc: string; created_at: Date; updated_at: Date }>("SELECT * FROM talent ORDER BY created_at DESC")).map(talentFromRow);
  const activity = (await q<{ id: string; at: Date; action: string; entity: string; label: string }>("SELECT id, at, action, entity, label FROM activity ORDER BY at DESC LIMIT 80")).map(
    (a): ActivityEntry => ({ id: a.id, at: new Date(a.at).toISOString(), action: a.action, entity: a.entity, label: a.label }),
  );
  return {
    ...data,
    settings: singles.settings ?? seedSettings,
    pages: singles.pages ?? seedPages,
    profile: toProfile(admin),
    applications: apps,
    messages,
    talent,
    activity,
  };
}

/* ── Saving changes from the dashboard ─────────────────────────── */
async function log(c: PoolClient | null, actor: string, action: string, entity: string, label: string) {
  const sql = "INSERT INTO activity (id, action, entity, label, actor) VALUES ($1, $2, $3, $4, $5)";
  const args = [randomId("act_"), action.slice(0, 40), entity.slice(0, 60), label.slice(0, 200), actor];
  if (c) await c.query(sql, args);
  else await q(sql, args);
}
export const logActivityServer = (actor: string, action: string, entity: string, label: string) => log(null, actor, action, entity, label);

const LABEL_FIELDS = ["title", "name", "fullName", "subject", "label"];
const labelOf = (o: Record<string, unknown>) => (LABEL_FIELDS.map((f) => o[f]).find((v) => typeof v === "string") as string) ?? "item";
const ENTITY: Record<string, string> = { leaders: "Leader", history: "History event", news: "Article", media: "Media item", social: "Social post", policies: "Manifesto section", publications: "Publication", wings: "Wing", applications: "Application", messages: "Message", talent: "Talent profile" };

export interface SyncBody {
  key: string;
  upsert?: Record<string, unknown>[];
  delete?: string[];
}

export async function syncCollection(admin: AdminRow, body: SyncBody) {
  const { key } = body;
  const upsert = Array.isArray(body.upsert) ? body.upsert : [];
  const del = Array.isArray(body.delete) ? body.delete : [];
  if (upsert.length + del.length > 500) throw new HttpError(413, "Too many changes in one request.");
  if (!del.every(isId)) throw new HttpError(422, "Invalid id.");

  if (isContentCollection(key)) {
    for (const item of upsert) {
      if (!isId(item.id)) throw new HttpError(422, "Invalid id.");
      assertSafeContent(item);
      if (JSON.stringify(item).length > 400_000) throw new HttpError(413, "This item is too large.");
      const errs = (validators[key as ContentCollection] as (x: unknown) => Record<string, string>)(item);
      const first = Object.values(errs)[0];
      if (first) throw new HttpError(422, first, { errors: errs });
    }
    await tx(async (c) => {
      for (const item of upsert) {
        const r = await c.query(
          `INSERT INTO items (collection, id, status, sort, data) VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (collection, id) DO UPDATE SET status = EXCLUDED.status, sort = EXCLUDED.sort, data = EXCLUDED.data, updated_at = now()
           RETURNING (xmax = 0) AS inserted`,
          [key, item.id, typeof item.status === "string" ? item.status : null, Number.isFinite(item.order) ? Math.trunc(item.order as number) : 0, JSON.stringify(item)],
        );
        if (upsert.length <= 3) await log(c, admin.username, r.rows[0]?.inserted ? "created" : "updated", ENTITY[key], labelOf(item));
      }
      if (upsert.length > 3) await log(c, admin.username, "reordered", ENTITY[key], `${upsert.length} items`);
      for (const id of del) {
        const r = await c.query("DELETE FROM items WHERE collection = $1 AND id = $2 RETURNING data", [key, id]);
        if (r.rowCount) await log(c, admin.username, "deleted", ENTITY[key], labelOf(r.rows[0].data));
      }
    });
    contentChanged();
    return;
  }

  if (isPrivateCollection(key)) {
    await tx(async (c) => {
      for (const item of upsert) {
        if (!isId(item.id)) throw new HttpError(422, "Invalid id.");
        if (key === "applications") {
          const row = (await c.query<AppRow>("SELECT id, application_id, status, enc, false AS has_photo, created_at, updated_at FROM applications WHERE id = $1 FOR UPDATE", [item.id])).rows[0];
          if (!row) continue;
          const cur = decryptJSON<AppSecret>(row.enc);
          const status = ["pending", "approved", "rejected"].includes(item.status as string) ? (item.status as string) : row.status;
          const next = { ...cur, notes: String(item.notes ?? cur.notes ?? "").slice(0, 2000), membershipNo: item.membershipNo ? String(item.membershipNo).slice(0, 40) : cur.membershipNo, reviewedAt: item.reviewedAt ? String(item.reviewedAt).slice(0, 40) : cur.reviewedAt };
          await c.query("UPDATE applications SET status = $2, enc = $3, updated_at = now() WHERE id = $1", [row.id, status, encryptJSON(next)]);
          if (status !== row.status) await log(c, admin.username, status, "Application", cur.fullName);
        } else if (key === "messages") {
          await c.query("UPDATE messages SET read = $2, updated_at = now() WHERE id = $1", [item.id, !!item.read]);
        } else {
          const status = ["new", "shortlisted", "contacted", "archived"].includes(item.status as string) ? (item.status as string) : "new";
          await c.query("UPDATE talent SET status = $2, updated_at = now() WHERE id = $1", [item.id, status]);
        }
      }
      for (const id of del) {
        const r = await c.query(`DELETE FROM ${key} WHERE id = $1`, [id]);
        if (r.rowCount) await log(c, admin.username, "deleted", ENTITY[key], id);
      }
    });
    if (key === "applications") contentChanged(); // public count
    return;
  }
  throw new HttpError(400, "Unknown collection.");
}

export async function saveSingletonServer(admin: AdminRow, key: string, data: unknown) {
  if (key !== "settings" && key !== "pages") throw new HttpError(400, "Unknown settings group.");
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new HttpError(422, "Invalid content.");
  assertSafeContent(data);
  if (JSON.stringify(data).length > 1_500_000) throw new HttpError(413, "This content is too large.");
  await q("INSERT INTO singletons (key, data) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data, updated_at = now()", [key, JSON.stringify(data)]);
  await logActivityServer(admin.username, "updated", key === "settings" ? "Website settings" : "Page content", key === "settings" ? "Website settings" : "Page content");
  contentChanged();
}
