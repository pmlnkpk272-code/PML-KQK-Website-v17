import type { NextRequest } from "next/server";
import { endOtherSessions, requireAdmin } from "@/lib/server/auth";
import { securityOverview } from "@/lib/server/admin";
import { handler, json } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = handler(async (req: NextRequest) => json(await securityOverview(await requireAdmin(req))));

/** Sign out every other device. */
export const DELETE = handler(async (req: NextRequest) => {
  const admin = await requireAdmin(req);
  await endOtherSessions(admin.id, admin.token_hash);
  return json({ ok: true });
});
