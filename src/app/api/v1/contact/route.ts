import type { NextRequest } from "next/server";
import { assertSameOrigin, handler, json, readJson } from "@/lib/server/http";
import { submitMessage } from "@/lib/server/public";

export const dynamic = "force-dynamic";

export const POST = handler(async (req: NextRequest) => {
  assertSameOrigin(req);
  await submitMessage(req, await readJson<Record<string, unknown>>(req, 32 * 1024));
  return json({ ok: true }, 201);
});
