import type { NextRequest } from "next/server";
import { assertSameOrigin, handler, json, readJson } from "@/lib/server/http";
import { submitApplication } from "@/lib/server/public";

export const dynamic = "force-dynamic";

export const POST = handler(async (req: NextRequest) => {
  assertSameOrigin(req);
  const body = await readJson<Record<string, unknown>>(req, 1024 * 1024);
  return json(await submitApplication(req, body), 201);
});
