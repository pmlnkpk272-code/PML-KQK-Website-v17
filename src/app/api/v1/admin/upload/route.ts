import type { NextRequest } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { requireAdmin } from "@/lib/server/auth";
import { HttpError, handler, json, readJson } from "@/lib/server/http";
import { hit } from "@/lib/server/ratelimit";
import { UPLOAD_RULES, hasBlobStore, isUploadKind } from "@/lib/server/uploads";

export const dynamic = "force-dynamic";

/** Where files go: Vercel Blob when a store is connected, otherwise the database. */
export const GET = handler(async (req: NextRequest) => {
  await requireAdmin(req);
  return json({ mode: hasBlobStore() ? "blob" : "db" });
});

/** Issues a short-lived, single-file upload token for Vercel Blob — only to a signed-in admin. */
export const POST = handler(async (req: NextRequest) => {
  const admin = await requireAdmin(req);
  if (!hasBlobStore()) throw new HttpError(400, "Uploads go to the database on this site.");
  const body = await readJson<HandleUploadBody>(req, 16 * 1024);
  if (body.type !== "blob.generate-client-token") throw new HttpError(400, "Unsupported upload request.");
  const r = await hit("upload:" + admin.id, 300, 3600);
  if (r.exceeded) throw new HttpError(429, "Upload limit reached. Please try again later.", { retryAfter: r.retryAfter });
  const result = await handleUpload({
    body,
    request: req,
    onBeforeGenerateToken: async (pathname, clientPayload) => {
      if (!isUploadKind(clientPayload)) throw new HttpError(400, "Unknown upload type.");
      const rule = UPLOAD_RULES[clientPayload];
      if (!rule.path.test(pathname)) throw new HttpError(400, "This file name or type is not allowed.");
      return { allowedContentTypes: [...rule.types], maximumSizeInBytes: rule.maxMb * 1024 * 1024, addRandomSuffix: true, validUntil: Date.now() + 10 * 60 * 1000, cacheControlMaxAge: 60 * 60 * 24 * 365 };
    },
  });
  return json(result);
});
