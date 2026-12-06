import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/server/auth";
import { exportBackup, restoreContent } from "@/lib/server/admin";
import { HttpError, handler, json, readJson } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = handler(async (req: NextRequest) => {
  await requireAdmin(req);
  const data = await exportBackup();
  return new Response(JSON.stringify(data, null, 2), {
    headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="pml-kqk-content-${data.exportedAt.slice(0, 10)}.json"`, "Cache-Control": "no-store" },
  });
});

export const POST = handler(async (req: NextRequest) => {
  const admin = await requireAdmin(req);
  const b = await readJson<{ app?: string; content?: Record<string, unknown> }>(req, 8 * 1024 * 1024);
  if (b.app !== "pml-kqk-website" || !b.content) throw new HttpError(422, "This is not a backup file from this website.");
  return json({ restored: await restoreContent(admin, b.content, "Backup file") });
});
