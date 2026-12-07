"use server";

import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db/client";
import { requireDeveloper } from "@/lib/admin/permissions";

export type TrackingStatus = { applied: boolean; tracking: boolean; carts: boolean; events: number; visits: number; orders: number };

async function counts(q: typeof sql) {
  const [e] = await q`select count(*)::int as n from visit_events`;
  const [v] = await q`select count(*)::int as n from visits`;
  const [o] = await q`select count(*)::int as n from orders`;
  return { events: e.n as number, visits: v.n as number, orders: o.n as number };
}

/** Read-only: is the richer-tracking update already in place? */
export async function trackingStatus(): Promise<TrackingStatus> {
  const [col] = await sql`select 1 as ok from information_schema.columns where table_name = 'visit_events' and column_name = 'detail'`;
  const [cart] = await sql`select 1 as ok from information_schema.tables where table_name = 'carts'`;
  return { applied: !!col && !!cart, tracking: !!col, carts: !!cart, ...(await counts(sql)) };
}

/** Applies ONLY the additive updates (detailed tracking columns, and the new carts table), in one transaction. If the row counts of events, visits or orders differ
 * afterwards it rolls back. Developer account only. */
export async function applyTrackingUpdate(): Promise<{ ok: boolean; message: string }> {
  await requireDeveloper();
  try {
    const msg = await sql.begin(async (tx) => {
      const before = await counts(tx as unknown as typeof sql);
      await tx`ALTER TABLE visit_events ADD COLUMN IF NOT EXISTS detail text`;
      await tx`ALTER TABLE visit_events DROP CONSTRAINT IF EXISTS visit_events_type_check`;
      await tx`ALTER TABLE visit_events ADD CONSTRAINT visit_events_type_check CHECK (type IN (
        'page_view','product_view','add_to_cart','remove_from_cart','cart_open','click','scroll','leave',
        'form_submit','checkout_submit','search','popup_shown','popup_closed','popup_signup'))`;
      // Server-side cart backup (restores a cart if the in-app browser wipes it). A brand new table: nothing existing changes.
      await tx`CREATE TABLE IF NOT EXISTS carts (
        visitor_id  text PRIMARY KEY,
        lines       jsonb NOT NULL,
        promo_code  text,
        updated_at  timestamptz NOT NULL DEFAULT now()
      )`;
      await tx`CREATE INDEX IF NOT EXISTS idx_carts_updated_at ON carts (updated_at)`;
      const after = await counts(tx as unknown as typeof sql);
      if (JSON.stringify(before) !== JSON.stringify(after)) throw new Error("Row counts changed, so nothing was saved.");
      return `Applied. Before and after: ${after.events} events, ${after.visits} visits, ${after.orders} orders (unchanged).`;
    });
    revalidatePath("/admin/developer/tracking");
    return { ok: true, message: msg as string };
  } catch (e) {
    return { ok: false, message: `Not applied: ${e instanceof Error ? e.message : "unknown error"}` };
  }
}
