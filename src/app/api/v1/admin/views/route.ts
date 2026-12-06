import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/server/auth";
import { viewsData } from "@/lib/server/admin";
import { handler, json } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = handler(async (req: NextRequest) => {
  await requireAdmin(req);
  return json(await viewsData());
});
