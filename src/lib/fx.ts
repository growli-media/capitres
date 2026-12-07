import "server-only";
import { sql, jsonb } from "@/lib/db/client";
import { DEFAULT_RATES, getRates, setRates, type Rates } from "@/lib/money";

/** The exchange rates the dashboard saved (IQD per 1 USD and per 1 EUR). Each save is one row in the existing
 * records table (kind "fx-rates"); the newest wins and the older rows stay as history. */
export interface RateEntry extends Rates { at: string; by: string }

let loadedAt = 0;
const TTL_MS = 30_000;

/** Puts the saved rates into the live money functions for this server process. Cheap (cached for 30 seconds), and
 * any problem leaves the current rates untouched, so prices can never break because of it. */
export async function loadRates(force = false): Promise<Rates> {
  if (!process.env.DATABASE_URL) return getRates();
  if (!force && Date.now() - loadedAt < TTL_MS) return getRates();
  try {
    const rows = await sql<{ payload: Partial<Rates> }[]>`select payload from records where kind = 'fx-rates' order by id desc limit 1`;
    setRates(rows[0]?.payload ?? DEFAULT_RATES);
    loadedAt = Date.now();
  } catch {
    /* keep what we have */
  }
  return getRates();
}

export async function saveRates(next: Rates, by: string): Promise<void> {
  await sql`insert into records (kind, payload) values ('fx-rates', ${jsonb({ usd: next.usd, eur: next.eur, by })})`;
  setRates(next);
  loadedAt = Date.now();
}

export async function listRateHistory(limit = 15): Promise<RateEntry[]> {
  if (!process.env.DATABASE_URL) return [];
  const rows = await sql<{ payload: Partial<Rates> & { by?: string }; created_at: Date }[]>`
    select payload, created_at from records where kind = 'fx-rates' order by id desc limit ${limit}`;
  return rows
    .filter((r) => typeof r.payload.usd === "number" && typeof r.payload.eur === "number")
    .map((r) => ({ usd: r.payload.usd as number, eur: r.payload.eur as number, by: r.payload.by ?? "Admin", at: new Date(r.created_at).toISOString() }));
}
