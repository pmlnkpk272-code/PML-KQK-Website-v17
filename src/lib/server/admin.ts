import "server-only";
import type { NextRequest } from "next/server";
import { q, tx } from "./db";
import { decryptJSON, encryptJSON, hashPassword, newTotpSecret, passwordProblem, randomId, verifyPassword, verifyTotp } from "./crypto";
import { HttpError, ipHash, str } from "./http";
import { endOtherSessions, toProfile, type AdminRow } from "./auth";
import { assertSafeContent, contentChanged, logActivityServer } from "./content";
import { CONTENT_COLLECTIONS, isContentCollection } from "./content-keys";
import { hit } from "./ratelimit";
import { hydrate } from "@/lib/data/migrate";
import { maskCnic } from "@/lib/data/validation";

type Admin = AdminRow & { token_hash: string };

/* ── Profile & password ────────────────────────────────────────── */
export async function updateProfile(admin: Admin, b: Record<string, unknown>) {
  const displayName = str(b.displayName, 80) || admin.display_name;
  const email = str(b.email, 120);
  if (email && !/^\S+@\S+\.\S+$/.test(email)) throw new HttpError(422, "Enter a valid email address.");
  const theme = b.theme === "dark" ? "dark" : "light";
  const p = (b.prefs ?? {}) as Record<string, unknown>;
  const landing = typeof p.landing === "string" && /^\/PML!@dm!n73(\/[a-z-]*)?$/.test(p.landing) ? p.landing : "/PML!@dm!n73";
  const prefs = { compactTables: !!p.compactTables, showActivity: p.showActivity !== false, landing };
  const rows = await q<AdminRow>("UPDATE admins SET display_name = $2, email = $3, theme = $4, prefs = $5 WHERE id = $1 RETURNING *", [admin.id, displayName, email, theme, JSON.stringify(prefs)]);
  return toProfile(rows[0]);
}

export async function changePassword(req: NextRequest, admin: Admin, current: string, next: string) {
  const r = await hit("pwchange:" + admin.id, 5, 900);
  if (r.exceeded) throw new HttpError(429, "Too many attempts. Please wait a few minutes.", { retryAfter: r.retryAfter });
  if (!(await verifyPassword(current, admin.password_hash))) throw new HttpError(400, "Current password is incorrect.", { errors: { current: "Current password is incorrect." } });
  const problem = passwordProblem(next, admin.username);
  if (problem) throw new HttpError(422, problem, { errors: { next: problem } });
  if (await verifyPassword(next, admin.password_hash)) throw new HttpError(422, "Choose a password different from the current one.", { errors: { next: "Choose a new password." } });
  await q("UPDATE admins SET password_hash = $2, password_changed_at = now(), must_change_password = false WHERE id = $1", [admin.id, await hashPassword(next)]);
  await endOtherSessions(admin.id, admin.token_hash);
  await q("INSERT INTO login_events (username, ip_hash, user_agent, success, reason) VALUES ($1, $2, $3, true, 'password-changed')", [admin.username, ipHash(req), (req.headers.get("user-agent") || "").slice(0, 200)]);
  await logActivityServer(admin.username, "changed", "Password", "Admin password");
}

/* ── Two-step verification ─────────────────────────────────────── */
export async function twoFactor(admin: Admin, b: { action?: string; code?: string; password?: string }) {
  if (b.action === "setup") {
    if (admin.totp_enabled) throw new HttpError(409, "Two-step verification is already on.");
    const secret = newTotpSecret();
    await q("UPDATE admins SET totp_secret = $2 WHERE id = $1", [admin.id, encryptJSON({ s: secret })]);
    const label = encodeURIComponent(`PML (KQK) Admin:${admin.username}`);
    return { secret, uri: `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent("PML (KQK) Admin")}&algorithm=SHA1&digits=6&period=30` };
  }
  const r = await hit("2fa-manage:" + admin.id, 6, 900);
  if (r.exceeded) throw new HttpError(429, "Too many attempts. Please wait a few minutes.", { retryAfter: r.retryAfter });
  if (b.action === "enable") {
    if (!admin.totp_secret) throw new HttpError(400, "Start the setup again.");
    const step = verifyTotp(decryptJSON<{ s: string }>(admin.totp_secret).s, String(b.code ?? ""));
    if (!step) throw new HttpError(400, "That code is not correct. Check the time on your phone and try again.");
    await q("UPDATE admins SET totp_enabled = true, totp_last_step = $2 WHERE id = $1", [admin.id, step]);
    await logActivityServer(admin.username, "enabled", "Two-step verification", "Authenticator app");
    return { ok: true };
  }
  if (b.action === "disable") {
    if (!(await verifyPassword(String(b.password ?? ""), admin.password_hash))) throw new HttpError(400, "Password is incorrect.");
    await q("UPDATE admins SET totp_enabled = false, totp_secret = NULL WHERE id = $1", [admin.id]);
    await logActivityServer(admin.username, "disabled", "Two-step verification", "Authenticator app");
    return { ok: true };
  }
  throw new HttpError(400, "Unknown action.");
}

/* ── Security log ──────────────────────────────────────────────── */
export async function securityOverview(admin: Admin) {
  const events = await q<{ at: Date; username: string; success: boolean; reason: string; user_agent: string; ip_hash: string }>(
    "SELECT at, username, success, reason, user_agent, ip_hash FROM login_events ORDER BY at DESC LIMIT 40",
  );
  const sessions = await q<{ token_hash: string; created_at: Date; last_seen: Date; user_agent: string; ip_hash: string }>(
    "SELECT token_hash, created_at, last_seen, user_agent, ip_hash FROM sessions WHERE admin_id = $1 AND kind = 'session' AND expires_at > now() ORDER BY last_seen DESC",
    [admin.id],
  );
  const device = (ua: string) => {
    const os = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iPhone / iPad" : /Mac OS/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "Unknown device";
    const br = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
    return `${br} on ${os}`;
  };
  return {
    events: events.map((e) => ({ at: new Date(e.at).toISOString(), username: e.username, success: e.success, reason: e.reason, device: device(e.user_agent || ""), network: e.ip_hash.slice(0, 8) })),
    sessions: sessions.map((s) => ({ current: s.token_hash === admin.token_hash, createdAt: new Date(s.created_at).toISOString(), lastSeen: new Date(s.last_seen).toISOString(), device: device(s.user_agent || ""), network: s.ip_hash.slice(0, 8) })),
    twoFactor: admin.totp_enabled,
  };
}

/* ── Views ─────────────────────────────────────────────────────── */
export async function viewsData() {
  const days = await q<{ day: string; views: number; visits: number }>("SELECT to_char(day, 'YYYY-MM-DD') AS day, views, visits FROM views_daily WHERE day > current_date - 400 ORDER BY day");
  const pages = await q<{ path: string; views: string }>("SELECT path, views::text FROM views_pages ORDER BY views DESC LIMIT 50");
  const first = await q<{ day: string }>("SELECT to_char(min(day), 'YYYY-MM-DD') AS day FROM views_daily");
  return {
    days: Object.fromEntries(days.map((d) => [d.day, d.views])),
    visits: Object.fromEntries(days.map((d) => [d.day, d.visits])),
    pages: Object.fromEntries(pages.map((p) => [p.path, Number(p.views)])),
    since: first[0]?.day ? new Date(first[0].day + "T00:00:00+05:00").toISOString() : new Date().toISOString(),
  };
}

/* ── Backup (content only; personal data stays in the database) ── */
export async function exportBackup() {
  const items = await q<{ collection: string; data: unknown }>("SELECT collection, data FROM items ORDER BY collection, sort");
  const singles = await q<{ key: string; data: unknown }>("SELECT key, data FROM singletons");
  const content: Record<string, unknown> = Object.fromEntries(CONTENT_COLLECTIONS.map((c) => [c, []]));
  for (const r of items) (content[r.collection] as unknown[]).push(r.data);
  for (const s of singles) content[s.key] = s.data;
  return { app: "pml-kqk-website", version: 16, exportedAt: new Date().toISOString(), content };
}

/** Replaces content collections / settings with a backup. Applications, messages and talent are not touched. */
export async function restoreContent(admin: Admin, content: Record<string, unknown>, label: string) {
  if (!content || typeof content !== "object") throw new HttpError(422, "This is not a valid backup file.");
  const keys = Object.keys(content).filter((k) => isContentCollection(k) || k === "settings" || k === "pages");
  if (!keys.length) throw new HttpError(422, "The backup file has no website content.");
  for (const k of keys) {
    const v = content[k];
    if (isContentCollection(k) && !Array.isArray(v)) throw new HttpError(422, `“${k}” in the backup is not a list.`);
    assertSafeContent(v, k);
  }
  await tx(async (c) => {
    for (const k of keys) {
      const v = content[k];
      if (isContentCollection(k)) {
        await c.query("DELETE FROM items WHERE collection = $1", [k]);
        for (const item of v as { id?: string; status?: string; order?: number }[]) {
          if (!item || typeof item.id !== "string" || !/^[\w-]{1,80}$/.test(item.id)) continue;
          await c.query("INSERT INTO items (collection, id, status, sort, data) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (collection, id) DO UPDATE SET data = EXCLUDED.data, status = EXCLUDED.status, sort = EXCLUDED.sort", [
            k, item.id, item.status ?? null, Number(item.order) || 0, JSON.stringify(item),
          ]);
        }
      } else {
        await c.query("INSERT INTO singletons (key, data) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data, updated_at = now()", [k, JSON.stringify(v)]);
      }
    }
    await c.query("INSERT INTO activity (id, action, entity, label, actor) VALUES ($1, 'restored', 'Content', $2, $3)", [randomId("act_"), label, admin.username]);
  });
  contentChanged();
  return keys;
}

/**
 * Brings over content that an earlier version (v1–v15) saved in this administrator's browser.
 * Data is upgraded to the current shape first. Uploaded files must already be on the server (the
 * browser uploads them and replaces the old `media:` references before calling this).
 */
export async function importBrowserData(admin: Admin, data: Record<string, unknown>) {
  if (!data || typeof data !== "object") throw new HttpError(422, "Nothing to import.");
  const upgraded: Record<string, unknown> = {};
  for (const k of Object.keys(data)) {
    if (isContentCollection(k) || k === "settings" || k === "pages") upgraded[k] = hydrate(k as never, data[k] as never);
  }
  const keys = Object.keys(upgraded).length ? await restoreContent(admin, upgraded, "Content saved in an administrator's browser") : [];

  // membership applications, messages and talent entries kept by the old version in that browser
  let people = 0;
  const apps = Array.isArray(data.applications) ? (data.applications as Record<string, string>[]) : [];
  for (const a of apps.slice(0, 5000)) {
    if (!a?.applicationId || !/^PMLKQK-\d{4}-[A-Z0-9]{6,10}$/.test(a.applicationId)) continue;
    const secret = {
      fullName: str(a.fullName, 100), guardianName: str(a.guardianName, 100), dob: str(a.dob, 10), gender: str(a.gender, 40),
      cnicMasked: a.cnicMasked && /^\*{5}-\*{7}-\d$/.test(a.cnicMasked) ? a.cnicMasked : maskCnic("0"), phone: str(a.phone, 20), email: str(a.email, 120),
      province: str(a.province, 60), district: str(a.district, 60), city: str(a.city, 60), address: str(a.address, 300), education: str(a.education, 60),
      occupation: str(a.occupation, 60), category: str(a.category, 60), notes: str(a.notes, 2000), membershipNo: a.membershipNo ? str(a.membershipNo, 40) : undefined, reviewedAt: a.reviewedAt,
    };
    const status = ["pending", "approved", "rejected"].includes(a.status) ? a.status : "pending";
    const r = await q("INSERT INTO applications (id, application_id, status, enc, created_at) VALUES ($1, $2, $3, $4, COALESCE($5::timestamptz, now())) ON CONFLICT DO NOTHING RETURNING id", [
      randomId("app_"), a.applicationId, status, encryptJSON(secret), a.createdAt && !Number.isNaN(Date.parse(a.createdAt)) ? a.createdAt : null,
    ]);
    people += r.length;
  }
  const msgs = Array.isArray(data.messages) ? (data.messages as Record<string, unknown>[]) : [];
  for (const m of msgs.slice(0, 5000)) {
    if (typeof m?.message !== "string") continue;
    await q("INSERT INTO messages (id, read, enc) VALUES ($1, $2, $3)", [randomId("msg_"), !!m.read, encryptJSON({ name: str(m.name, 100), email: str(m.email, 120), phone: str(m.phone, 20), subject: str(m.subject, 150), message: str(m.message, 5000) })]);
    people++;
  }
  const tal = Array.isArray(data.talent) ? (data.talent as Record<string, unknown>[]) : [];
  for (const t of tal.slice(0, 5000)) {
    if (typeof t?.fullName !== "string") continue;
    const status = ["new", "shortlisted", "contacted", "archived"].includes(t.status as string) ? (t.status as string) : "new";
    await q("INSERT INTO talent (id, status, enc) VALUES ($1, $2, $3)", [randomId("tal_"), status, encryptJSON({
      fullName: str(t.fullName, 100), email: str(t.email, 120), phone: str(t.phone, 20), city: str(t.city, 60), profession: str(t.profession, 100), field: str(t.field, 100),
      experience: str(t.experience, 60), qualification: str(t.qualification, 120), profileUrl: str(t.profileUrl, 300), contribution: str(t.contribution, 3000),
    })]);
    people++;
  }

  // page views counted by the old version in that browser
  const v = data.views as { days?: Record<string, number>; visits?: Record<string, number>; pages?: Record<string, number> } | undefined;
  if (v?.days) {
    for (const [day, n] of Object.entries(v.days)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(n)) continue;
      await q("INSERT INTO views_daily (day, views, visits) VALUES ($1, $2, $3) ON CONFLICT (day) DO UPDATE SET views = views_daily.views + EXCLUDED.views, visits = views_daily.visits + EXCLUDED.visits", [day, Math.max(0, Math.trunc(n)), Math.max(0, Math.trunc(v.visits?.[day] ?? 0))]);
    }
    for (const [path, n] of Object.entries(v.pages ?? {})) {
      if (!/^\/[\w\-/]{0,150}$/.test(path) || !Number.isFinite(n)) continue;
      await q("INSERT INTO views_pages (path, views) VALUES ($1, $2) ON CONFLICT (path) DO UPDATE SET views = views_pages.views + EXCLUDED.views", [path, Math.max(0, Math.trunc(n))]);
    }
  }
  if (people) contentChanged();
  return { content: keys, people };
}
