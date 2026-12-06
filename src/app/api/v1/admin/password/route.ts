import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/server/auth";
import { changePassword } from "@/lib/server/admin";
import { handler, json, readJson } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const POST = handler(async (req: NextRequest) => {
  const admin = await requireAdmin(req, { allowPendingPassword: true });
  const b = await readJson<{ current?: unknown; next?: unknown }>(req, 4096);
  await changePassword(req, admin, String(b.current ?? ""), String(b.next ?? ""));
  return json({ ok: true });
});
