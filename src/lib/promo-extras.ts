import "server-only";
import { sql, jsonb } from "@/lib/db/client";

/** The extra settings a promo code can carry: a name (dashboard only), rules (minimum pieces / minimum cart total)
 * and a share of the delivery price taken off. Saved as one small row per code in the existing records table
 * (kind "promo-extra"), so the promo_codes table itself is not changed. Codes without a row behave exactly as before. */
export interface PromoExtra {
  note: string;
  minQty: number | null;
  minSubtotal: number | null;
  shippingPercent: number | null;
}

const KIND = "promo-extra";
const clean = (x: unknown): PromoExtra => {
  const o = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null);
  return {
    note: typeof o.note === "string" ? o.note : "",
    minQty: num(o.minQty),
    minSubtotal: num(o.minSubtotal),
    shippingPercent: num(o.shippingPercent),
  };
};

export async function listPromoExtras(): Promise<Record<string, PromoExtra>> {
  const rows = await sql<{ payload: { code?: string } & Record<string, unknown> }[]>`select payload from records where kind = ${KIND} order by id asc`.catch(() => []);
  const out: Record<string, PromoExtra> = {};
  for (const r of rows) if (typeof r.payload?.code === "string") out[r.payload.code.toUpperCase()] = clean(r.payload);
  return out;
}

export async function getPromoExtra(code: string): Promise<PromoExtra | undefined> {
  const rows = await sql<{ payload: Record<string, unknown> }[]>`
    select payload from records where kind = ${KIND} and payload->>'code' = ${code.toUpperCase()} order by id desc limit 1
  `.catch(() => []);
  return rows[0] ? clean(rows[0].payload) : undefined;
}

export async function savePromoExtra(code: string, extra: PromoExtra): Promise<void> {
  const c = code.toUpperCase();
  const row = jsonb({ code: c, ...extra });
  const upd = await sql`update records set payload = ${row}::jsonb where kind = ${KIND} and payload->>'code' = ${c} returning id`;
  if (upd.length === 0) await sql`insert into records (kind, payload) values (${KIND}, ${row}::jsonb)`;
}

export async function deletePromoExtra(code: string): Promise<void> {
  await sql`delete from records where kind = ${KIND} and payload->>'code' = ${code.toUpperCase()}`;
}
