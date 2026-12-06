import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/server/auth";
import { syncCollection, type SyncBody } from "@/lib/server/content";
import { handler, json, readJson } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const POST = handler(async (req: NextRequest) => {
  const admin = await requireAdmin(req);
  await syncCollection(admin, await readJson<SyncBody>(req, 3 * 1024 * 1024));
  return json({ ok: true });
});
