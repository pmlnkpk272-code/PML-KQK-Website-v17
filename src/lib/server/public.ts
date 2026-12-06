import "server-only";
import { randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";
import { q } from "./db";
import { encryptJSON, decryptJSON, fingerprint, randomId } from "./crypto";
import { HttpError, ipHash, str } from "./http";
import { limitOrThrow } from "./ratelimit";
import { contentChanged } from "./content";
import { validateApplication, type ApplicationInput } from "@/lib/data/membership-rules";
import { maskCnic, validators } from "@/lib/data/validation";
import { MEMBERSHIP_CATEGORIES } from "@/lib/data/types";

/** Bots fill hidden fields and submit instantly; people don't. */
function looksAutomated(body: { website?: unknown; startedAt?: unknown }) {
  if (typeof body.website === "string" && body.website.trim()) return true;
  const started = Number(body.startedAt);
  return !Number.isFinite(started) || Date.now() - started < 2500;
}

/* ── Passport photo: a small data URL, checked by its real bytes ── */
function parsePhoto(dataUrl: string) {
  const m = /^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m) throw new HttpError(422, "Please upload the photograph again.", { errors: { photo: "Please upload the photograph again." } });
  const bytes = Buffer.from(m[2], "base64");
  if (bytes.length > 600 * 1024) throw new HttpError(422, "The photograph is too large.", { errors: { photo: "Photo must be under 600 KB after compression." } });
  const isWebp = bytes.subarray(0, 4).toString() === "RIFF" && bytes.subarray(8, 12).toString() === "WEBP";
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8;
  const isPng = bytes.subarray(1, 4).toString() === "PNG";
  if (!(isWebp || isJpeg || isPng)) throw new HttpError(422, "The photograph is not a valid image.", { errors: { photo: "The photograph is not a valid image." } });
  return { bytes, type: isWebp ? "image/webp" : isJpeg ? "image/jpeg" : "image/png" };
}

const APP_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newApplicationId = () => `PMLKQK-${new Date().getFullYear()}-${Array.from(randomBytes(8), (b) => APP_CHARS[b % APP_CHARS.length]).join("")}`;

export async function submitApplication(req: NextRequest, body: Partial<ApplicationInput> & { website?: string; startedAt?: number }) {
  const ip = ipHash(req);
  await limitOrThrow([
    { bucket: "apply:" + ip, limit: 5, windowSec: 3600 },
    { bucket: "apply-day:" + ip, limit: 20, windowSec: 86400 },
  ], "Too many applications from this network. Please try again later.");
  if (looksAutomated(body)) throw new HttpError(400, "Please fill in the form and submit it again.");

  const f: ApplicationInput = {
    fullName: str(body.fullName, 100), guardianName: str(body.guardianName, 100), dob: str(body.dob, 10), gender: str(body.gender, 40),
    cnic: str(body.cnic, 15), phone: str(body.phone, 20), email: str(body.email, 120), province: str(body.province, 60),
    district: str(body.district, 60), city: str(body.city, 60), address: str(body.address, 300), education: str(body.education, 60),
    occupation: str(body.occupation, 60), category: str(body.category, 60), photo: typeof body.photo === "string" ? body.photo : "", declaration: body.declaration === true,
  };
  const errors = validateApplication(f, MEMBERSHIP_CATEGORIES as unknown as string[]);
  if (Object.keys(errors).length) throw new HttpError(422, "Please complete the highlighted fields.", { errors });
  const photo = parsePhoto(f.photo);

  // one application per CNIC — matched by a keyed fingerprint, the CNIC itself is never stored
  const cnicHash = fingerprint("cnic", f.cnic.replace(/\D/g, ""));
  const dup = await q("SELECT 1 FROM applications WHERE cnic_hash = $1 AND status <> 'rejected' LIMIT 1", [cnicHash]);
  if (dup.length) throw new HttpError(409, "An application with this CNIC has already been submitted. Use your Application ID to check its status.", { errors: { cnic: "An application with this CNIC already exists." } });

  const id = randomId("app_");
  const applicationId = newApplicationId();
  const secret = {
    fullName: f.fullName, guardianName: f.guardianName, dob: f.dob, gender: f.gender, cnicMasked: maskCnic(f.cnic), phone: f.phone, email: f.email,
    province: f.province, district: f.district, city: f.city, address: f.address, education: f.education, occupation: f.occupation, category: f.category, notes: "",
  };
  await q("INSERT INTO applications (id, application_id, status, cnic_hash, enc, photo, photo_type) VALUES ($1, $2, 'pending', $3, $4, $5, $6)", [
    id, applicationId, cnicHash, encryptJSON(secret), photo.bytes, photo.type,
  ]);
  contentChanged();
  return { applicationId };
}

/** Status only — never personal data. Rate-limited so IDs can't be guessed. */
export async function applicationStatus(req: NextRequest, applicationId: string) {
  await limitOrThrow([{ bucket: "status:" + ipHash(req), limit: 15, windowSec: 900 }], "Too many checks. Please wait a few minutes and try again.");
  const idIn = str(applicationId, 40).toUpperCase();
  if (!/^PMLKQK-\d{4}-[A-Z0-9]{6,10}$/.test(idIn)) return null;
  const rows = await q<{ status: string; enc: string; created_at: Date }>("SELECT status, enc, created_at FROM applications WHERE application_id = $1", [idIn]);
  if (!rows.length) return null;
  const s = decryptJSON<{ membershipNo?: string; notes?: string }>(rows[0].enc);
  return {
    applicationId: idIn,
    status: rows[0].status,
    createdAt: new Date(rows[0].created_at).toISOString(),
    membershipNo: rows[0].status === "approved" ? s.membershipNo ?? null : null,
    note: rows[0].status === "rejected" ? s.notes || null : null,
  };
}

export async function submitMessage(req: NextRequest, body: Record<string, unknown>) {
  const ip = ipHash(req);
  await limitOrThrow([{ bucket: "msg:" + ip, limit: 5, windowSec: 3600 }, { bucket: "msg-day:" + ip, limit: 20, windowSec: 86400 }], "Too many messages from this network. Please try again later.");
  if (looksAutomated(body)) throw new HttpError(400, "Please fill in the form and send it again.");
  const m = { name: str(body.name, 100), email: str(body.email, 120), phone: str(body.phone, 20), subject: str(body.subject, 150), message: str(body.message, 5000) };
  const errors = validators.messages(m);
  if (Object.keys(errors).length) throw new HttpError(422, "Please complete the highlighted fields.", { errors });
  await q("INSERT INTO messages (id, enc) VALUES ($1, $2)", [randomId("msg_"), encryptJSON(m)]);
}

export async function submitTalent(req: NextRequest, body: Record<string, unknown>) {
  const ip = ipHash(req);
  await limitOrThrow([{ bucket: "talent:" + ip, limit: 3, windowSec: 3600 }, { bucket: "talent-day:" + ip, limit: 10, windowSec: 86400 }], "Too many submissions from this network. Please try again later.");
  if (looksAutomated(body)) throw new HttpError(400, "Please fill in the form and submit it again.");
  const x = {
    fullName: str(body.fullName, 100), email: str(body.email, 120), phone: str(body.phone, 20), city: str(body.city, 60), profession: str(body.profession, 100),
    field: str(body.field, 100), experience: str(body.experience, 60), qualification: str(body.qualification, 120), profileUrl: str(body.profileUrl, 300), contribution: str(body.contribution, 3000),
  };
  const errors = validators.talent(x);
  if (Object.keys(errors).length) throw new HttpError(422, "Please complete the highlighted fields.", { errors });
  await q("INSERT INTO talent (id, enc) VALUES ($1, $2)", [randomId("tal_"), encryptJSON(x)]);
}

/* ── Visitor counter ───────────────────────────────────────────── */
const COUNTED = /^\/(?:|about|vision|history|leadership|wings|manifesto|constitution|news|news\/[a-z0-9-]{1,120}|media|publications|social|membership|talent-bank|contact)$/;
export const pkDay = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date());

export async function recordView(req: NextRequest, body: { path?: unknown; newVisit?: unknown }) {
  const path = str(body.path, 200).replace(/\/+$/, "") || "/";
  if (!COUNTED.test(path)) return;
  const ua = req.headers.get("user-agent") || "";
  if (/bot|crawl|spider|slurp|preview|headless|lighthouse/i.test(ua)) return;
  await limitOrThrow([{ bucket: "view:" + ipHash(req), limit: 120, windowSec: 600 }]);
  const day = pkDay();
  await q(
    `INSERT INTO views_daily (day, views, visits) VALUES ($1, 1, $2)
     ON CONFLICT (day) DO UPDATE SET views = views_daily.views + 1, visits = views_daily.visits + EXCLUDED.visits`,
    [day, body.newVisit === true ? 1 : 0],
  );
  await q("INSERT INTO views_pages (path, views) VALUES ($1, 1) ON CONFLICT (path) DO UPDATE SET views = views_pages.views + 1", [path]);
}
