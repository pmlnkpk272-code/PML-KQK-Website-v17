import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/server/auth";
import { updateProfile } from "@/lib/server/admin";
import { handler, json, readJson } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const PATCH = handler(async (req: NextRequest) => {
  const admin = await requireAdmin(req);
  return json({ profile: await updateProfile(admin, await readJson(req, 8 * 1024)) });
});
