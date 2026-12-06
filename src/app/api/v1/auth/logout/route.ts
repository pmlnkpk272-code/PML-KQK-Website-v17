import type { NextRequest } from "next/server";
import { logout } from "@/lib/server/auth";
import { handler, json } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const POST = handler(async (req: NextRequest) => {
  await logout(req);
  return json({ ok: true });
});
