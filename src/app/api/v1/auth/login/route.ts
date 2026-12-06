import type { NextRequest } from "next/server";
import { login } from "@/lib/server/auth";
import { handler, json, readJson } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const POST = handler(async (req: NextRequest) => {
  const b = await readJson<{ username?: unknown; password?: unknown }>(req, 4096);
  const r = await login(req, typeof b.username === "string" ? b.username : "", typeof b.password === "string" ? b.password : "");
  return json(r);
});
