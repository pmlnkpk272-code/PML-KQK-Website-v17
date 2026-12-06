import "server-only";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number, opts: object) => Promise<Buffer>;

/* ── Keys ──────────────────────────────────────────────────────── */
/**
 * 32-byte master key. Taken from DATA_ENCRYPTION_KEY when it is set (recommended: keeps the key out
 * of the database); otherwise the site generates one on first start and keeps it in the database
 * (see ensureSchema), so the site works with no extra configuration.
 */
let generatedKey: Buffer | null = null;
export const setGeneratedKey = (b64: string) => { generatedKey = Buffer.from(b64, "base64"); };
export const hasEnvKey = () => !!process.env.DATA_ENCRYPTION_KEY?.trim();
function masterKey(): Buffer {
  const raw = process.env.DATA_ENCRYPTION_KEY?.trim();
  if (raw) {
    const buf = /^[0-9a-f]{64}$/i.test(raw) ? Buffer.from(raw, "hex") : Buffer.from(raw, "base64");
    if (buf.length !== 32) throw new Error("DATA_ENCRYPTION_KEY must be 32 bytes (base64 or 64 hex characters).");
    return buf;
  }
  if (generatedKey) return generatedKey;
  throw new Error("Encryption key not loaded yet.");
}
const subKey = (purpose: string) => createHmac("sha256", masterKey()).update(purpose).digest();

/* ── Encryption of personal data (AES-256-GCM) ─────────────────── */
export function encryptJSON(value: unknown): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", subKey("pii-v1"), iv);
  const ct = Buffer.concat([c.update(JSON.stringify(value), "utf8"), c.final()]);
  return `v1.${iv.toString("base64")}.${c.getAuthTag().toString("base64")}.${ct.toString("base64")}`;
}
export function decryptJSON<T>(enc: string): T {
  const [v, iv, tag, ct] = enc.split(".");
  if (v !== "v1") throw new Error("Unknown encryption version");
  const d = createDecipheriv("aes-256-gcm", subKey("pii-v1"), Buffer.from(iv, "base64"));
  d.setAuthTag(Buffer.from(tag, "base64"));
  return JSON.parse(Buffer.concat([d.update(Buffer.from(ct, "base64")), d.final()]).toString("utf8")) as T;
}

/** Keyed, irreversible fingerprint (e.g. of a CNIC or an IP) — lets us match without storing the value. */
export const fingerprint = (purpose: string, value: string) => createHmac("sha256", subKey("fp-" + purpose)).update(value).digest("base64url");

/* ── Passwords (scrypt, N=2^15) ────────────────────────────────── */
const SCRYPT = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  const key = await scrypt(pw.normalize("NFKC"), salt, 64, SCRYPT);
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString("base64")}$${key.toString("base64")}`;
}
export async function verifyPassword(pw: string, stored: string) {
  const [alg, n, r, p, salt, key] = stored.split("$");
  if (alg !== "scrypt") return false;
  const expected = Buffer.from(key, "base64");
  const got = await scrypt(pw.normalize("NFKC"), Buffer.from(salt, "base64"), expected.length, { N: +n, r: +r, p: +p, maxmem: SCRYPT.maxmem });
  return got.length === expected.length && timingSafeEqual(got, expected);
}
/** Used for unknown usernames so a failed login always costs the same time. */
let dummy: string | null = null;
export async function burnPasswordCheck(pw: string) {
  dummy ??= await hashPassword("not-a-real-password-" + randomBytes(8).toString("hex"));
  await verifyPassword(pw, dummy);
}

export function passwordProblem(pw: string, username = ""): string | null {
  if (pw.length < 10) return "Use at least 10 characters.";
  if (pw.length > 200) return "Use at most 200 characters.";
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) => re.test(pw)).length;
  if (classes < 3) return "Mix at least three of: lowercase, uppercase, numbers, symbols.";
  if (username && pw.toLowerCase().includes(username.toLowerCase())) return "The password must not contain the username.";
  if (/^(.)\1+$/.test(pw) || /password|123456|qwerty/i.test(pw)) return "This password is too easy to guess.";
  return null;
}

/* ── Tokens ────────────────────────────────────────────────────── */
export const newToken = () => randomBytes(32).toString("base64url");
export const sha256 = (s: string) => createHash("sha256").update(s).digest("base64url");
export const randomId = (prefix = "") => prefix + randomBytes(9).toString("base64url");

/* ── TOTP (RFC 6238, 30 s, 6 digits, SHA-1 — what authenticator apps use) ── */
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function newTotpSecret() {
  const bytes = randomBytes(20);
  let bits = "", out = "";
  for (const b of bytes) bits += b.toString(2).padStart(8, "0");
  for (let i = 0; i + 5 <= bits.length; i += 5) out += B32[parseInt(bits.slice(i, i + 5), 2)];
  return out;
}
function b32decode(s: string) {
  let bits = "";
  for (const ch of s.replace(/=+$/, "").toUpperCase()) { const v = B32.indexOf(ch); if (v < 0) continue; bits += v.toString(2).padStart(5, "0"); }
  const out = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(out);
}
function totpAt(secret: string, counter: number) {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const h = createHmac("sha1", b32decode(secret)).update(msg).digest();
  const o = h[h.length - 1] & 0xf;
  const code = ((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).toString().padStart(6, "0");
  return code;
}
/**
 * Accepts the current code and one step either side (clock drift).
 * Returns the matched time step (so a code can't be replayed), or 0 when the code is wrong.
 */
export function verifyTotp(secret: string, code: string, lastStep = 0): number {
  const c = code.replace(/\s/g, "");
  if (!/^\d{6}$/.test(c)) return 0;
  const now = Math.floor(Date.now() / 30000);
  for (const d of [-1, 0, 1]) {
    const step = now + d;
    if (step <= lastStep) continue;
    const a = Buffer.from(totpAt(secret, step)), b = Buffer.from(c);
    if (a.length === b.length && timingSafeEqual(a, b)) return step;
  }
  return 0;
}
