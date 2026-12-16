import "server-only";
import { randomBytes } from "node:crypto";
import { sql, jsonb } from "@/lib/db/client";
import type { AutoDiscount } from "@/lib/commerce/config";

/** Automatic discounts (no code). Saved as small rows in the existing records table (kind "auto-discount"), so no
 * database change is needed. They only affect the delivery price for now. */
export interface StoredDiscount {
  id: string;
  name: string;
  enabled: boolean;
  region: "IQ" | "INTL" | null;
  minQty: number | null;
  minSubtotal: number | null;
  shippingPercent: number;
  startsAt: string | null;
  endsAt: string | null;
  createdAt: string;
}

const KIND = "auto-discount";
const EXAMPLE_NAME = "New Year: half-price delivery abroad";
const EXAMPLE_ENDS = "2026-12-31T23:59:59.999Z";
const newId = () => `d_${randomBytes(4).toString("hex")}`;

function clean(x: unknown): StoredDiscount | null {
  const o = x as Partial<StoredDiscount> | null;
  if (!o || typeof o.id !== "string" || typeof o.shippingPercent !== "number") return null;
  const pos = (v: unknown) => (typeof v === "number" && v > 0 ? v : null);
  return {
    id: o.id,
    name: typeof o.name === "string" ? o.name : "",
    enabled: o.enabled !== false,
    region: o.region === "IQ" || o.region === "INTL" ? o.region : null,
    minQty: pos(o.minQty),
    minSubtotal: pos(o.minSubtotal),
    shippingPercent: Math.min(100, Math.max(1, Math.round(o.shippingPercent))),
    startsAt: typeof o.startsAt === "string" ? o.startsAt : null,
    endsAt: typeof o.endsAt === "string" ? o.endsAt : null,
    createdAt: typeof o.createdAt === "string" ? o.createdAt : new Date(0).toISOString(),
  };
}

export async function listDiscounts(): Promise<StoredDiscount[]> {
  const rows = await sql<{ payload: unknown }[]>`select payload from records where kind = ${KIND} order by id asc`.catch(() => []);
  return rows.map((r) => clean(r.payload)).filter((d): d is StoredDiscount => !!d);
}

export async function getDiscount(id: string): Promise<StoredDiscount | undefined> {
  return (await listDiscounts()).find((d) => d.id === id);
}

export async function saveDiscount(input: Omit<StoredDiscount, "id" | "createdAt"> & { id?: string }): Promise<string> {
  const id = input.id ?? newId();
  const existing = input.id ? await getDiscount(input.id) : undefined;
  const row = jsonb({ ...input, id, createdAt: existing?.createdAt ?? new Date().toISOString() });
  const upd = await sql`update records set payload = ${row}::jsonb where kind = ${KIND} and payload->>'id' = ${id} returning id`;
  if (upd.length === 0) await sql`insert into records (kind, payload) values (${KIND}, ${row}::jsonb)`;
  return id;
}

export async function setDiscountEnabled(id: string, enabled: boolean): Promise<void> {
  const d = await getDiscount(id);
  if (d) await saveDiscount({ ...d, enabled });
}

export async function deleteDiscount(id: string): Promise<void> {
  await sql`delete from records where kind = ${KIND} and payload->>'id' = ${id}`;
}

export const isRunning = (d: StoredDiscount, now = Date.now()) =>
  d.enabled && (!d.startsAt || new Date(d.startsAt).getTime() <= now) && (!d.endsAt || new Date(d.endsAt).getTime() >= now);

/** What checkout and the cart use: only discounts that are switched on and inside their dates. */
export async function listActiveDiscounts(): Promise<AutoDiscount[]> {
  await ensureExampleDiscount();
  let all = await listDiscounts();
  // The example first ended on 1 January; it now ends on 31 December (only the untouched example is corrected).
  const old = all.filter((d) => d.name === EXAMPLE_NAME && d.endsAt === "2027-01-01T23:59:59.999Z");
  for (const d of old) await saveDiscount({ ...d, endsAt: EXAMPLE_ENDS }).catch(() => {});
  if (old.length) all = await listDiscounts();
  return all.filter((d) => isRunning(d)).map((d) => ({
    id: d.id,
    name: d.name,
    region: d.region,
    ...(d.minQty ? { minQty: d.minQty } : {}),
    ...(d.minSubtotal ? { minSubtotal: d.minSubtotal } : {}),
    shippingPercent: d.shippingPercent,
    ...(d.endsAt ? { endsAt: d.endsAt } : {}),
  }));
}

/** The New Year example is added once, the first time anything reads the discounts (the cart, checkout or the Discounts
 * page). A marker row stops it coming back if someone deletes it later. The marker is claimed in one statement, so two
 * requests at the same moment cannot both create it. */
export async function ensureExampleDiscount(): Promise<void> {
  const claimed = await sql<{ id: number }[]>`
    insert into records (kind, payload)
    select 'auto-discount-seeded', ${jsonb({ at: new Date().toISOString() })}::jsonb
    where not exists (select 1 from records where kind = 'auto-discount-seeded')
    returning id
  `.catch(() => []);
  if (claimed.length === 0) return;
  await saveDiscount({
    name: EXAMPLE_NAME,
    enabled: true,
    region: "INTL",
    minQty: 2,
    minSubtotal: null,
    shippingPercent: 50,
    startsAt: null,
    endsAt: EXAMPLE_ENDS,
  });
}
