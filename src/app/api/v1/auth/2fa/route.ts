import type { NextRequest } from "next/server";
import { verifySecondStep } from "@/lib/server/auth";
import { handler, json, readJson } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const POST = handler(async (req: NextRequest) => {
  const b = await readJson<{ code?: unknown }>(req, 1024);
  return json(await verifySecondStep(req, typeof b.code === "string" ? b.code : ""));
});
