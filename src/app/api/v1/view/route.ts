import type { NextRequest } from "next/server";
import { assertSameOrigin, handler, json, readJson } from "@/lib/server/http";
import { recordView } from "@/lib/server/public";
import { hasDatabase } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export const POST = handler(async (req: NextRequest) => {
  assertSameOrigin(req);
  if (hasDatabase()) await recordView(req, await readJson(req, 1024));
  return json({ ok: true });
});
