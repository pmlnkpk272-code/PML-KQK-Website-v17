import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/server/auth";
import { q } from "@/lib/server/db";
import { randomId } from "@/lib/server/crypto";
import { HttpError, handler, json, readJson, str } from "@/lib/server/http";
import { hit } from "@/lib/server/ratelimit";
import { CHUNK_SIZE, UPLOAD_RULES, isUploadKind, sniffImage } from "@/lib/server/uploads";

export const dynamic = "force-dynamic";

const folder = { image: "images", video: "videos", doc: "docs" } as const;

/** start → {id, chunkSize}; finish → {url}. Admin only. */
export const POST = handler(async (req: NextRequest) => {
  const admin = await requireAdmin(req);
  const b = await readJson<{ action?: string; id?: string; name?: string; type?: string; size?: number; kind?: string }>(req, 4096);
  if (b.action === "start") {
    const r = await hit("upload:" + admin.id, 300, 3600);
    if (r.exceeded) throw new HttpError(429, "Upload limit reached. Please try again later.", { retryAfter: r.retryAfter });
    if (!isUploadKind(b.kind)) throw new HttpError(400, "Unknown upload type.");
    const rule = UPLOAD_RULES[b.kind];
    const name = str(b.name, 120).normalize("NFKD").replace(/[^\w.-]+/g, "-");
    const type = str(b.type, 100) || "application/octet-stream";
    const size = Number(b.size);
    if (!rule.path.test(`${folder[b.kind]}/${name}`)) throw new HttpError(400, "This file name or type is not allowed.");
    if (!(rule.types as readonly string[]).includes(type)) throw new HttpError(400, "This file type is not allowed.");
    if (!Number.isInteger(size) || size <= 0 || size > rule.maxMb * 1024 * 1024) throw new HttpError(413, `File is too large (max ${rule.maxMb} MB).`);
    const id = randomId("f").replace(/[^\w]/g, "x");
    await q("INSERT INTO files (id, name, type, kind, size, chunks) VALUES ($1, $2, $3, $4, $5, $6)", [id, name, type, b.kind, size, Math.ceil(size / CHUNK_SIZE)]);
    await q("DELETE FROM files WHERE complete = false AND created_at < now() - interval '1 day'"); // abandoned uploads
    return json({ id, chunkSize: CHUNK_SIZE });
  }
  if (b.action === "finish") {
    const id = str(b.id, 40);
    const f = (await q<{ id: string; name: string; kind: string; size: string; chunks: number }>("SELECT id, name, kind, size::text, chunks FROM files WHERE id = $1 AND complete = false", [id]))[0];
    if (!f) throw new HttpError(404, "Upload not found.");
    const got = (await q<{ n: number; total: string }>("SELECT count(*)::int AS n, coalesce(sum(length(data)),0)::text AS total FROM file_chunks WHERE file_id = $1", [id]))[0];
    if (got.n !== f.chunks || got.total !== f.size) throw new HttpError(400, "The upload is incomplete. Please try again.");
    if (f.kind === "image") {
      const first = (await q<{ data: Buffer }>("SELECT substring(data from 1 for 16) AS data FROM file_chunks WHERE file_id = $1 AND idx = 0", [id]))[0];
      if (!first || !sniffImage(new Uint8Array(first.data))) {
        await q("DELETE FROM files WHERE id = $1", [id]);
        throw new HttpError(400, "This is not a valid image.");
      }
    }
    await q("UPDATE files SET complete = true WHERE id = $1", [id]);
    return json({ url: `/api/v1/files/${id}/${encodeURIComponent(f.name)}${f.kind === "doc" ? "?download=1" : ""}` });
  }
  throw new HttpError(400, "Unknown action.");
});

/** One chunk of raw bytes: PUT ?id=…&idx=… */
export const PUT = handler(async (req: NextRequest) => {
  await requireAdmin(req);
  const id = str(req.nextUrl.searchParams.get("id"), 40);
  const idx = Number(req.nextUrl.searchParams.get("idx"));
  const f = (await q<{ size: string; chunks: number }>("SELECT size::text, chunks FROM files WHERE id = $1 AND complete = false", [id]))[0];
  if (!f || !Number.isInteger(idx) || idx < 0 || idx >= f.chunks) throw new HttpError(400, "Invalid upload part.");
  const buf = Buffer.from(await req.arrayBuffer());
  const expected = idx < f.chunks - 1 ? CHUNK_SIZE : Number(f.size) - CHUNK_SIZE * (f.chunks - 1);
  if (buf.length !== expected) throw new HttpError(400, "Upload part has the wrong size.");
  await q("INSERT INTO file_chunks (file_id, idx, data) VALUES ($1, $2, $3) ON CONFLICT (file_id, idx) DO UPDATE SET data = EXCLUDED.data", [id, idx, buf]);
  return json({ ok: true });
});
