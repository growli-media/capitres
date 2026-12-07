import "server-only";
import { sql, jsonb } from "@/lib/db/client";
import { cleanHubConfig, DEFAULT_HUB, type HubConfig } from "./config";

/** Latest saved hub. Any problem (no database, nothing saved yet) falls back to the default hub. */
export async function getHubConfig(): Promise<HubConfig> {
  if (!process.env.DATABASE_URL) return DEFAULT_HUB;
  try {
    const rows = await sql<{ payload: unknown }[]>`select payload from records where kind = 'ig-hub' order by id desc limit 1`;
    if (!rows[0]) return DEFAULT_HUB;
    const c = cleanHubConfig(rows[0].payload);
    return c.links.length === 0 && !rows[0].payload ? DEFAULT_HUB : c;
  } catch {
    return DEFAULT_HUB;
  }
}

/** Adds one row to the existing records table (older versions stay as history, the newest wins). */
export async function saveHubConfig(c: HubConfig): Promise<void> {
  await sql`insert into records (kind, payload) values ('ig-hub', ${jsonb(c as unknown as Record<string, unknown>)})`;
}
