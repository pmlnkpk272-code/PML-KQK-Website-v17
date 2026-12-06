import { currentAdmin, toProfile } from "@/lib/server/auth";
import { handler, json } from "@/lib/server/http";
import { hasDatabase } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export const GET = handler(async () => {
  if (!hasDatabase()) return json({ profile: null, database: false });
  const a = await currentAdmin();
  return json({ profile: a ? toProfile(a) : null, database: true });
});
