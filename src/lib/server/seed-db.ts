import "server-only";
import type { PoolClient, QueryResultRow } from "pg";
import { seedCollections, seedPages, seedSettings } from "@/lib/data/seed";
import { CONTENT_COLLECTIONS } from "./content-keys";
import { ensureAdminAccount } from "./auth";

/** Fills an empty database with the party's published content and initial admin account (runs once, on first start). */
export async function seedDatabase(c: PoolClient) {
  for (const name of CONTENT_COLLECTIONS) {
    for (const item of seedCollections[name] as unknown as { id: string; status?: string; order?: number }[]) {
      await c.query(
        "INSERT INTO items (collection, id, status, sort, data) VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING",
        [name, item.id, item.status ?? null, item.order ?? 0, JSON.stringify(item)],
      );
    }
  }
  await c.query("INSERT INTO singletons (key, data) VALUES ('settings', $1) ON CONFLICT DO NOTHING", [JSON.stringify(seedSettings)]);
  await c.query("INSERT INTO singletons (key, data) VALUES ('pages', $1) ON CONFLICT DO NOTHING", [JSON.stringify(seedPages)]);
  await ensureAdminAccount(<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []) =>
    c.query<T>(text, params).then((r) => r.rows),
  );
}
