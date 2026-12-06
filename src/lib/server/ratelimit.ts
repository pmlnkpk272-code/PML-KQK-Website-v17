import "server-only";
import { q } from "./db";
import { HttpError } from "./http";

/**
 * Fixed-window counters kept in Postgres, so limits hold across every serverless instance.
 * `hit` adds one and reports whether the limit is now exceeded.
 */
export async function hit(bucket: string, limit: number, windowSec: number) {
  const rows = await q<{ count: number; reset_at: Date }>(
    `INSERT INTO rate_limits (bucket, count, reset_at) VALUES ($1, 1, now() + make_interval(secs => $2))
     ON CONFLICT (bucket) DO UPDATE SET
       count = CASE WHEN rate_limits.reset_at < now() THEN 1 ELSE rate_limits.count + 1 END,
       reset_at = CASE WHEN rate_limits.reset_at < now() THEN now() + make_interval(secs => $2) ELSE rate_limits.reset_at END
     RETURNING count, reset_at`,
    [bucket, windowSec],
  );
  const { count, reset_at } = rows[0];
  return { count, exceeded: count > limit, retryAfter: Math.max(1, Math.ceil((new Date(reset_at).getTime() - Date.now()) / 1000)), remaining: Math.max(0, limit - count) };
}

/** Current state without counting. */
export async function peek(bucket: string, limit: number) {
  const rows = await q<{ count: number; reset_at: Date }>("SELECT count, reset_at FROM rate_limits WHERE bucket = $1 AND reset_at > now()", [bucket]);
  if (!rows.length) return { count: 0, exceeded: false, retryAfter: 0, remaining: limit };
  const { count, reset_at } = rows[0];
  return { count, exceeded: count >= limit, retryAfter: Math.max(1, Math.ceil((new Date(reset_at).getTime() - Date.now()) / 1000)), remaining: Math.max(0, limit - count) };
}

export const clearBucket = (bucket: string) => q("DELETE FROM rate_limits WHERE bucket = $1", [bucket]);

/** Throws 429 when any of the given limits is exceeded. */
export async function limitOrThrow(checks: { bucket: string; limit: number; windowSec: number }[], message = "Too many requests. Please wait a little and try again.") {
  for (const c of checks) {
    const r = await hit(c.bucket, c.limit, c.windowSec);
    if (r.exceeded) throw new HttpError(429, message, { retryAfter: r.retryAfter });
  }
}

/** Housekeeping, run occasionally. */
export async function sweep() {
  await q("DELETE FROM rate_limits WHERE reset_at < now() - interval '1 day'");
  await q("DELETE FROM sessions WHERE expires_at < now()");
  await q("DELETE FROM login_events WHERE at < now() - interval '180 days'");
}
