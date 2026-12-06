import type { NextRequest } from "next/server";
import QRCode from "qrcode";
import { requireAdmin } from "@/lib/server/auth";
import { twoFactor } from "@/lib/server/admin";
import { handler, json, readJson } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const POST = handler(async (req: NextRequest) => {
  const admin = await requireAdmin(req);
  const b = await readJson<{ action?: string; code?: string; password?: string }>(req, 2048);
  const r = await twoFactor(admin, b);
  if ("uri" in r && r.uri) return json({ ...r, qr: await QRCode.toDataURL(r.uri, { margin: 1, width: 220, color: { dark: "#0a3d1f", light: "#ffffff" } }) });
  return json(r);
});
