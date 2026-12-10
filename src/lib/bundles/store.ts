import "server-only";
import { sql, jsonb } from "@/lib/db/client";
import { cleanBundle, type Bundle } from "./shared";

/** Sets live in the existing records table (kind "bundle"). Every save adds a row; the newest row per set wins,
 * so nothing is ever overwritten or lost and no database change is needed. */
async function rows(): Promise<Bundle[]> {
  if (!process.env.DATABASE_URL) return [];
  const r = await sql<{ payload: Record<string, unknown> }[]>`
    select distinct on (payload->>'id') payload from records
    where kind = 'bundle' and payload->>'id' is not null
    order by payload->>'id', id desc
  `;
  // The Coach set example ships with its own cover picture until one is uploaded in the dashboard.
  return r
    .map((x) => cleanBundle(x.payload))
    .map((b) => (b.id === "coachset" && !b.cover ? { ...b, cover: "/sets/coach-set-cutout.png", coverText: true, coverCutout: true } : b))
    .filter((b) => b.id && !b.removed);
}

export async function listBundles(): Promise<Bundle[]> {
  try { return (await rows()).sort((a, b) => a.name.en.localeCompare(b.name.en)); } catch { return []; }
}

export async function getBundle(id: string): Promise<Bundle | null> {
  try { return (await rows()).find((b) => b.id === id) ?? null; } catch { return null; }
}

export async function saveBundle(b: Bundle): Promise<void> {
  await sql`insert into records (kind, payload) values ('bundle', ${jsonb(b as unknown as Record<string, unknown>)})`;
}

export function newBundleId(): string {
  const A = "abcdefghjkmnpqrstuvwxyz23456789";
  let s = "";
  for (let i = 0; i < 8; i++) s += A[Math.floor(Math.random() * A.length)];
  return s;
}
