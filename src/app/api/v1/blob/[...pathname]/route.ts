import type { NextRequest } from "next/server";
import { BlobNotFoundError, get } from "@vercel/blob";
import { hasBlobStore } from "@/lib/server/uploads";

export const dynamic = "force-dynamic";

const INLINE = /^(image\/(webp|gif|jpeg|png)|video\/(mp4|webm))$/;
const VALID_PATH = /^(images|videos|docs)\/[\w.-]{1,150}$/;

/** Streams private Vercel Blob assets (images, videos, documents) through the app server. */
export async function GET(req: NextRequest, ctx: { params: Promise<{ pathname: string[] }> }) {
  if (!hasBlobStore()) return new Response("Not found", { status: 404 });
  const pathname = (await ctx.params).pathname.join("/");
  if (!VALID_PATH.test(pathname) || pathname.includes("..")) {
    return new Response("Not found", { status: 404 });
  }

  try {
    const result = await get(pathname, {
      access: "private",
      ifNoneMatch: req.headers.get("if-none-match") || undefined,
    });
    if (!result) return new Response("Not found", { status: 404 });

    const cacheControl = "public, max-age=31536000, s-maxage=31536000, immutable";
    if (result.statusCode === 304) {
      return new Response(null, { status: 304, headers: { ETag: result.blob.etag, "Cache-Control": cacheControl } });
    }

    const isDoc = pathname.startsWith("docs/");
    const inline = !isDoc && INLINE.test(result.blob.contentType) && !req.nextUrl.searchParams.has("download");
    const filename = pathname.split("/").pop() || "file";

    return new Response(result.stream, {
      status: 200,
      headers: {
        "Content-Type": inline ? result.blob.contentType : "application/octet-stream",
        "Content-Length": String(result.blob.size),
        "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${filename.replace(/"/g, "")}"`,
        ETag: result.blob.etag,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": cacheControl,
      },
    });
  } catch (e) {
    if (e instanceof BlobNotFoundError) return new Response("Not found", { status: 404 });
    throw e;
  }
}
