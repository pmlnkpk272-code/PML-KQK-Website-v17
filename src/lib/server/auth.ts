import "server-only";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import type { QueryResultRow } from "pg";
import { q } from "./db";
import { burnPasswordCheck, decryptJSON, fingerprint, hashPassword, newToken, sha256, verifyPassword, verifyTotp } from "./crypto";
import { HttpError, assertSameOrigin, ipHash } from "./http";
import { clearBucket, hit, peek } from "./ratelimit";
import type { AdminProfile } from "@/lib/data/types";

/* ── Policy ────────────────────────────────────────────────────── */
export const SESSION_HOURS = 8;         // absolute lifetime
const IDLE_MINUTES = 120;               // signed out after 2 h without activity
const MAX_FAILS = 5;                    // wrong passwords before the account is locked
const FAIL_WINDOW = 15 * 60;            // …counted over 15 minutes
const BASE_LOCK = 15 * 60;              // first lock 15 min, then 30, 60 … up to 24 h
const IP_LIMIT = { per15: 10, perDay: 40 };
const TICKET_MINUTES = 5;               // time to type the 2-step code

const prod = process.env.NODE_ENV === "production";
export const SESSION_COOKIE = prod ? "__Host-pmlkqk_s" : "pmlkqk_s";
const TICKET_COOKIE = prod ? "__Host-pmlkqk_2fa" : "pmlkqk_2fa";
const cookieOpts = (maxAge: number) => ({ httpOnly: true, secure: prod, sameSite: "strict" as const, path: "/", maxAge });

export interface AdminRow {
  id: number;
  username: string;
  display_name: string;
  email: string;
  role: AdminProfile["role"];
  password_hash: string;
  totp_secret: string | null;
  totp_enabled: boolean;
  totp_last_step: string | number;
  must_change_password: boolean;
  theme: "light" | "dark";
  prefs: Partial<AdminProfile["prefs"]>;
}

export const DEFAULT_PREFS: AdminProfile["prefs"] = { compactTables: false, landing: "/PML!@dm!n73", showActivity: true };

export const toProfile = (a: AdminRow): AdminProfile => ({
  username: a.username,
  displayName: a.display_name,
  email: a.email,
  role: a.role,
  theme: a.theme,
  prefs: { ...DEFAULT_PREFS, ...a.prefs },
  twoFactor: a.totp_enabled,
  mustChangePassword: a.must_change_password,
});

/* ── First account ─────────────────────────────────────────────── */
/**
 * Created once, when the database has no administrator yet.
 * With ADMIN_PASSWORD set, that password is used. Without it, the agreed starting login is used
 * (username Admin; only its scrypt hash is in the code) and the dashboard makes the administrator
 * choose a new password before anything else can be done.
 */
const STARTING_PASSWORD_HASH = "scrypt$32768$8$1$IYmOXrVi297eetG+m/mJlQ==$MnTbCSqQcZzfpEp2YyWLwL8CoZsvX3t8EwIkW/CnLBjoeKS0zuWYMtINvLY/LAVEJNht8Sz7vwAxTGMCT8g/zQ==";
export async function ensureAdminAccount(
  queryFn: <T extends QueryResultRow = QueryResultRow>(text: string, params?: unknown[]) => Promise<T[]> = q,
) {
  const rows = await queryFn<{ n: string }>("SELECT count(*)::text AS n FROM admins");
  if (rows[0].n !== "0") return;
  const username = (process.env.ADMIN_USERNAME || "Admin").trim();
  const pw = process.env.ADMIN_PASSWORD;
  const hash = pw && pw.length >= 8 ? await hashPassword(pw) : STARTING_PASSWORD_HASH;
  await queryFn(
    "INSERT INTO admins (username, password_hash, must_change_password) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING",
    [username, hash, !(pw && pw.length >= 8)],
  );
}

async function logEvent(req: NextRequest, username: string, success: boolean, reason: string) {
  await q("INSERT INTO login_events (username, ip_hash, user_agent, success, reason) VALUES ($1, $2, $3, $4, $5)", [
    username.slice(0, 80), ipHash(req), (req.headers.get("user-agent") || "").slice(0, 200), success, reason,
  ]).catch(() => {});
}

/* ── Lockout ───────────────────────────────────────────────────── */
const userKey = (username: string) => fingerprint("user", username.trim().toLowerCase());

async function lockedFor(uk: string) {
  const lock = await peek("lock:" + uk, 1);
  return lock.count > 0 ? lock.retryAfter : 0;
}

/** Counts a failed attempt; locks the account once MAX_FAILS is reached. */
async function recordFailure(uk: string) {
  const f = await hit("fail:" + uk, MAX_FAILS, FAIL_WINDOW);
  if (f.count < MAX_FAILS) return { attemptsLeft: MAX_FAILS - f.count, lockedSeconds: 0 };
  const level = (await hit("lock-level:" + uk, 1000, 24 * 3600)).count; // repeats within a day lock longer
  const seconds = Math.min(BASE_LOCK * 2 ** (level - 1), 24 * 3600);
  await q(
    `INSERT INTO rate_limits (bucket, count, reset_at) VALUES ($1, 1, now() + make_interval(secs => $2))
     ON CONFLICT (bucket) DO UPDATE SET count = 1, reset_at = now() + make_interval(secs => $2)`,
    ["lock:" + uk, seconds],
  );
  await clearBucket("fail:" + uk);
  return { attemptsLeft: 0, lockedSeconds: seconds };
}

const lockMessage = (s: number) => `Too many wrong attempts. For security, sign-in is locked for ${Math.ceil(s / 60)} minute${Math.ceil(s / 60) === 1 ? "" : "s"}.`;

/* ── Sessions ──────────────────────────────────────────────────── */
async function startSession(req: NextRequest, adminId: number) {
  const token = newToken();
  await q(
    "INSERT INTO sessions (token_hash, admin_id, kind, ip_hash, user_agent, expires_at) VALUES ($1, $2, 'session', $3, $4, now() + make_interval(hours => $5))",
    [sha256(token), adminId, ipHash(req), (req.headers.get("user-agent") || "").slice(0, 200), SESSION_HOURS],
  );
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, cookieOpts(SESSION_HOURS * 3600));
  jar.delete(TICKET_COOKIE);
}

/* ── Login ─────────────────────────────────────────────────────── */
export async function login(req: NextRequest, usernameIn: string, password: string) {
  assertSameOrigin(req, { requireHeader: true });
  const username = usernameIn.trim().slice(0, 80);
  const ip = ipHash(req);
  // only failed attempts count against the network, so normal sign-ins never lock anyone out
  for (const [b, limit] of [["login-ip:" + ip, IP_LIMIT.per15], ["login-ip-day:" + ip, IP_LIMIT.perDay]] as const) {
    const r = await peek(b, limit);
    if (r.exceeded) {
      await logEvent(req, username, false, "ip-limit");
      throw new HttpError(429, "Too many failed sign-in attempts from this network. Please try again later.", { retryAfter: r.retryAfter });
    }
  }
  if (!username || !password || password.length > 200) throw new HttpError(400, "Enter your username and password.");
  await ensureAdminAccount();

  const uk = userKey(username);
  const locked = await lockedFor(uk);
  if (locked) {
    await logEvent(req, username, false, "locked");
    throw new HttpError(423, lockMessage(locked), { retryAfter: locked, locked: true });
  }

  const rows = await q<AdminRow>("SELECT * FROM admins WHERE lower(username) = lower($1)", [username]);
  const admin = rows[0];
  const ok = admin ? await verifyPassword(password, admin.password_hash) : (await burnPasswordCheck(password), false);
  if (!ok) {
    await hit("login-ip:" + ip, IP_LIMIT.per15, 900);
    await hit("login-ip-day:" + ip, IP_LIMIT.perDay, 86400);
    const f = await recordFailure(uk);
    await logEvent(req, username, false, f.lockedSeconds ? "wrong-password-locked" : "wrong-password");
    if (f.lockedSeconds) throw new HttpError(423, lockMessage(f.lockedSeconds), { retryAfter: f.lockedSeconds, locked: true });
    throw new HttpError(401, "Incorrect username or password.", { attemptsLeft: f.attemptsLeft });
  }

  if (admin.totp_enabled && admin.totp_secret && process.env.ADMIN_DISABLE_2FA !== "true") {
    const ticket = newToken();
    await q(
      "INSERT INTO sessions (token_hash, admin_id, kind, ip_hash, user_agent, expires_at) VALUES ($1, $2, '2fa', $3, $4, now() + make_interval(mins => $5))",
      [sha256(ticket), admin.id, ip, (req.headers.get("user-agent") || "").slice(0, 200), TICKET_MINUTES],
    );
    (await cookies()).set(TICKET_COOKIE, ticket, cookieOpts(TICKET_MINUTES * 60));
    return { twoFactor: true as const };
  }

  await clearBucket("fail:" + uk);
  await startSession(req, admin.id);
  await logEvent(req, admin.username, true, "password");
  return { profile: toProfile(admin) };
}

/** Second step: the 6-digit code from the authenticator app. */
export async function verifySecondStep(req: NextRequest, code: string) {
  assertSameOrigin(req, { requireHeader: true });
  const jar = await cookies();
  const ticket = jar.get(TICKET_COOKIE)?.value;
  if (!ticket) throw new HttpError(401, "Your sign-in expired. Please enter your password again.", { restart: true });
  const rows = await q<AdminRow & { attempts: number; token_hash: string }>(
    "SELECT a.*, s.attempts, s.token_hash FROM sessions s JOIN admins a ON a.id = s.admin_id WHERE s.token_hash = $1 AND s.kind = '2fa' AND s.expires_at > now()",
    [sha256(ticket)],
  );
  const admin = rows[0];
  if (!admin) throw new HttpError(401, "Your sign-in expired. Please enter your password again.", { restart: true });
  const uk = userKey(admin.username);
  const locked = await lockedFor(uk);
  if (locked) throw new HttpError(423, lockMessage(locked), { retryAfter: locked, locked: true });

  const secret = admin.totp_secret ? decryptJSON<{ s: string }>(admin.totp_secret).s : "";
  const step = secret ? verifyTotp(secret, code, Number(admin.totp_last_step)) : 0;
  if (!step) {
    await q("UPDATE sessions SET attempts = attempts + 1 WHERE token_hash = $1", [admin.token_hash]);
    const f = await recordFailure(uk);
    await logEvent(req, admin.username, false, "wrong-2fa-code");
    if (f.lockedSeconds || admin.attempts + 1 >= MAX_FAILS) {
      await q("DELETE FROM sessions WHERE token_hash = $1", [admin.token_hash]);
      throw new HttpError(423, lockMessage(f.lockedSeconds || BASE_LOCK), { locked: true, restart: true });
    }
    throw new HttpError(401, "That code is not correct. Check the time on your phone and try again.", { attemptsLeft: f.attemptsLeft });
  }
  await q("DELETE FROM sessions WHERE token_hash = $1", [admin.token_hash]);
  await q("UPDATE admins SET totp_last_step = $2 WHERE id = $1", [admin.id, step]);
  await clearBucket("fail:" + uk);
  await startSession(req, admin.id);
  await logEvent(req, admin.username, true, "password+2fa");
  return { profile: toProfile(admin) };
}

export async function logout(req: NextRequest) {
  assertSameOrigin(req, { requireHeader: true });
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await q("DELETE FROM sessions WHERE token_hash = $1", [sha256(token)]);
  jar.delete(SESSION_COOKIE);
  jar.delete(TICKET_COOKIE);
}

/** The signed-in administrator, or null. Refreshes the idle timer. */
export async function currentAdmin(): Promise<(AdminRow & { token_hash: string }) | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const rows = await q<AdminRow & { token_hash: string; last_seen: Date }>(
    `SELECT a.*, s.token_hash, s.last_seen FROM sessions s JOIN admins a ON a.id = s.admin_id
     WHERE s.token_hash = $1 AND s.kind = 'session' AND s.expires_at > now() AND s.last_seen > now() - make_interval(mins => $2)`,
    [sha256(token), IDLE_MINUTES],
  );
  const a = rows[0];
  if (!a) return null;
  if (Date.now() - new Date(a.last_seen).getTime() > 60_000) await q("UPDATE sessions SET last_seen = now() WHERE token_hash = $1", [a.token_hash]);
  return a;
}

/**
 * Guard for every admin API: signed in, and for changes a same-origin request with the admin header.
 * While the starting password is still in use, only the password change is allowed.
 */
export async function requireAdmin(req: NextRequest, { allowPendingPassword = false } = {}) {
  if (req.method !== "GET" && req.method !== "HEAD") assertSameOrigin(req, { requireHeader: true });
  const admin = await currentAdmin();
  if (!admin) throw new HttpError(401, "Your session has ended. Please sign in again.", { signedOut: true });
  if (admin.must_change_password && !allowPendingPassword) throw new HttpError(403, "Choose a new password first.", { mustChangePassword: true });
  return admin;
}

/** Signs out every other session of this admin (after a password change, or on request). */
export const endOtherSessions = (adminId: number, keepTokenHash: string) =>
  q("DELETE FROM sessions WHERE admin_id = $1 AND token_hash <> $2", [adminId, keepTokenHash]);
