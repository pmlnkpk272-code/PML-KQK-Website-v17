import type { NextRequest } from "next/server";
import { assertSameOrigin, handler, json, readJson } from "@/lib/server/http";
import { applicationStatus } from "@/lib/server/public";

export const dynamic = "force-dynamic";

export const POST = handler(async (req: NextRequest) => {
  assertSameOrigin(req);
  const b = await readJson<{ applicationId?: unknown }>(req, 1024);
  const r = await applicationStatus(req, typeof b.applicationId === "string" ? b.applicationId : "");
  return r ? json(r) : json({ error: "No application found with this ID." }, 404);
});
