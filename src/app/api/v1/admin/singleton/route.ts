import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/server/auth";
import { saveSingletonServer } from "@/lib/server/content";
import { handler, json, readJson } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const PUT = handler(async (req: NextRequest) => {
  const admin = await requireAdmin(req);
  const b = await readJson<{ key?: string; data?: unknown }>(req, 3 * 1024 * 1024);
  await saveSingletonServer(admin, String(b.key), b.data);
  return json({ ok: true });
});
