import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/server/auth";
import { getAdminSnapshot } from "@/lib/server/content";
import { handler, json } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = handler(async (req: NextRequest) => json(await getAdminSnapshot(await requireAdmin(req))));
