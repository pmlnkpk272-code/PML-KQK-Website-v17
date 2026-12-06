import type { NextRequest } from "next/server";
import { q, hasDatabase } from "@/lib/server/db";
import { CHUNK_SIZE } from "@/lib/server/uploads";

export const dynamic = "force-dynamic";

const INLINE = /^(image\/(webp|gif|jpeg|png)|video\/(mp4|webm))$/;

/** Files uploaded by the admin (published content), streamed from the database with range support for video. */
export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string; name: string }> }) {
  const { id } = await ctx.params;
  if (!hasDatabase() || !/^[\w]{4,40}$/.test(id)) return new Response("Not found", { status: 404 });
  const f = (await q<{ name: string; type: string; size: string; chunks: number }>("SELECT name, type, size::text, chunks FROM files WHERE id = $1 AND complete = true", [id]))[0];
  if (!f) return new Response("Not found", { status: 404 });
  const size = Number(f.size);
  const inline = INLINE.test(f.type) && !req.nextUrl.searchParams.has("download");
  let start = 0, end = size - 1, status = 200;
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") || "");
  if (m && (m[1] || m[2])) {
    if (m[1]) { start = Number(m[1]); end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1; }
    else { start = Math.max(0, size - Number(m[2])); }
    if (start > end || start >= size) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    status = 206;
  }
  const first = Math.floor(start / CHUNK_SIZE), last = Math.floor(end / CHUNK_SIZE);
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for (let i = first; i <= last; i++) {
          const from = i === first ? start - i * CHUNK_SIZE : 0;
          const to = i === last ? end - i * CHUNK_SIZE : CHUNK_SIZE - 1;
          const row = (await q<{ data: Buffer }>("SELECT substring(data from $3 for $4) AS data FROM file_chunks WHERE file_id = $1 AND idx = $2", [id, i, from + 1, to - from + 1]))[0];
          if (!row) throw new Error("missing chunk");
          controller.enqueue(new Uint8Array(row.data));
        }
        controller.close();
      } catch (e) {
        controller.error(e);
      }
    },
  });
  return new Response(stream, {
    status,
    headers: {
      "Content-Type": inline ? f.type : "application/octet-stream",
      "Content-Length": String(end - start + 1),
      "Accept-Ranges": "bytes",
      ...(status === 206 ? { "Content-Range": `bytes ${start}-${end}/${size}` } : {}),
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${f.name.replace(/"/g, "")}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
    },
  });
}
