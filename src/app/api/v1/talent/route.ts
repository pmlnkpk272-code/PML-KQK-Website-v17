import type { NextRequest } from "next/server";
import { assertSameOrigin, handler, json, readJson } from "@/lib/server/http";
import { submitTalent } from "@/lib/server/public";

export const dynamic = "force-dynamic";

export const POST = handler(async (req: NextRequest) => {
  assertSameOrigin(req);
  await submitTalent(req, await readJson<Record<string, unknown>>(req, 32 * 1024));
  return json({ ok: true }, 201);
});
