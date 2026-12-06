import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/server/auth";
import { q } from "@/lib/server/db";
import { handler, isId, json } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/** Applicant photos are private: only a signed-in administrator can load them. */
export const GET = handler(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  await requireAdmin(req);
  const { id } = await ctx.params;
  if (!isId(id)) return json({ error: "Not found" }, 404);
  const rows = await q<{ photo: Buffer | null; photo_type: string | null }>("SELECT photo, photo_type FROM applications WHERE id = $1", [id]);
  const r = rows[0];
  if (!r?.photo) return json({ error: "Not found" }, 404);
  return new Response(new Uint8Array(r.photo), {
    headers: { "Content-Type": r.photo_type || "image/webp", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Content-Disposition": "inline" },
  });
});
