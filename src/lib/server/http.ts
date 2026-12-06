import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { fingerprint } from "./crypto";
import { DatabaseNotConfiguredError, ensureSchema, hasDatabase } from "./db";

export class HttpError extends Error {
  constructor(public status: number, message: string, public extra: Record<string, unknown> = {}) {
    super(message);
  }
}

const NO_STORE = { "Cache-Control": "no-store, max-age=0", "X-Robots-Tag": "noindex" };

export const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  NextResponse.json(data, { status, headers: { ...NO_STORE, ...headers } });

/** Client IP as seen by Vercel's edge (x-forwarded-for is set by the platform, first hop is the client). */
export function clientIp(req: NextRequest) {
  const xff = req.headers.get("x-vercel-forwarded-for") || req.headers.get("x-forwarded-for");
  return (xff?.split(",")[0] || req.headers.get("x-real-ip") || "0.0.0.0").trim();
}
export const ipHash = (req: NextRequest) => fingerprint("ip", clientIp(req));

/**
 * CSRF / cross-site protection for every state-changing request:
 *  - the browser must say the request is same-origin (Origin or Sec-Fetch-Site), and
 *  - admin calls must also carry the custom header, which a cross-site form can't send.
 */
export function assertSameOrigin(req: NextRequest, { requireHeader = false } = {}) {
  const site = req.headers.get("sec-fetch-site");
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  let ok = false;
  if (origin) {
    try { ok = new URL(origin).host === host; } catch { ok = false; }
  } else if (site) ok = site === "same-origin";
  if (!ok) throw new HttpError(403, "Cross-site request blocked.");
  if (requireHeader && req.headers.get("x-pmlkqk") !== "1") throw new HttpError(403, "Missing request header.");
}

/** Reads a JSON body with a hard size limit (bytes). */
export async function readJson<T>(req: NextRequest, maxBytes = 256 * 1024): Promise<T> {
  const len = Number(req.headers.get("content-length") || 0);
  if (len > maxBytes) throw new HttpError(413, "Request is too large.");
  const text = await req.text();
  if (Buffer.byteLength(text) > maxBytes) throw new HttpError(413, "Request is too large.");
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new HttpError(400, "Invalid request body.");
  }
}

/** Wraps a route handler: maps known errors to clean JSON responses and never leaks stack traces. */
export function handler<A extends unknown[]>(fn: (req: NextRequest, ...rest: A) => Promise<Response>) {
  return async (req: NextRequest, ...rest: A): Promise<Response> => {
    try {
      if (hasDatabase()) await ensureSchema(); // tables, first content and the encryption key are ready before any work
      return await fn(req, ...rest);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message, ...e.extra }, e.status, e.status === 429 && e.extra.retryAfter ? { "Retry-After": String(e.extra.retryAfter) } : {});
      if (e instanceof DatabaseNotConfiguredError) return json({ error: e.message, setup: "database" }, 503);
      console.error("[api]", req.method, req.nextUrl.pathname, e);
      return json({ error: "Something went wrong on the server. Please try again." }, 500);
    }
  };
}

/* ── Small validators ──────────────────────────────────────────── */
export const str = (v: unknown, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");
export const isId = (v: unknown): v is string => typeof v === "string" && /^[\w-]{1,80}$/.test(v);
