import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/server/auth";
import { importBrowserData } from "@/lib/server/admin";
import { handler, json, readJson } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const POST = handler(async (req: NextRequest) => {
  const admin = await requireAdmin(req);
  return json(await importBrowserData(admin, await readJson(req, 12 * 1024 * 1024)));
});
