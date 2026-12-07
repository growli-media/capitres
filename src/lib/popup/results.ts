import "server-only";
import { sql } from "@/lib/db/client";
import { PAID_STATUSES } from "@/lib/admin/queries";

export interface PopupResults {
  days: number | null;
  shown: number;
  closed: number;
  signups: number;
  /** Orders (paid) that used a code the popup handed out, and what they came to (IQD). */
  orders: number;
  revenue: number;
  /** Products people were looking at when they signed up, most first. */
  topProducts: { slug: string; signups: number }[];
  /** Signups per day, oldest first (last 14 days). */
  daily: { day: string; signups: number }[];
}

/** Read-only. "Shown/closed" come from visit tracking (needs the Database update); signups, orders and products
 * come from the saved signups themselves, so they are right even if tracking is not updated yet. */
export async function getPopupResults(days: number | null): Promise<PopupResults> {
  const since = days === null ? null : new Date(Date.now() - days * 86_400_000);
  const ev = since
    ? await sql<{ type: string; n: number }[]>`
        select type, count(distinct visit_id)::int as n from visit_events
        where type in ('popup_shown','popup_closed') and occurred_at >= ${since} group by type`.catch(() => [])
    : await sql<{ type: string; n: number }[]>`
        select type, count(distinct visit_id)::int as n from visit_events
        where type in ('popup_shown','popup_closed') group by type`.catch(() => []);
  const sign = since
    ? await sql<{ code: string; slug: string | null; created_at: Date }[]>`
        select payload->>'code' as code, payload->>'productSlug' as slug, created_at from records
        where kind = 'newsletter' and payload->>'source' = 'popup' and created_at >= ${since}`
    : await sql<{ code: string; slug: string | null; created_at: Date }[]>`
        select payload->>'code' as code, payload->>'productSlug' as slug, created_at from records
        where kind = 'newsletter' and payload->>'source' = 'popup'`;

  const codes = sign.map((s) => s.code).filter(Boolean);
  const ord = codes.length
    ? await sql<{ n: number; revenue: string }[]>`
        select count(*)::int as n, coalesce(sum((totals->>'total')::int), 0)::text as revenue from orders
        where promo_code = any(${codes}) and status = any(${PAID_STATUSES}) and deleted_at is null`
    : [{ n: 0, revenue: "0" }];

  const prod = new Map<string, number>();
  for (const s of sign) if (s.slug) prod.set(s.slug, (prod.get(s.slug) ?? 0) + 1);
  const dayMap = new Map<string, number>();
  for (const s of sign) {
    const k = new Date(s.created_at).toISOString().slice(0, 10);
    dayMap.set(k, (dayMap.get(k) ?? 0) + 1);
  }
  const daily: PopupResults["daily"] = [];
  for (let i = 13; i >= 0; i--) {
    const k = new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10);
    daily.push({ day: k, signups: dayMap.get(k) ?? 0 });
  }
  return {
    days,
    shown: ev.find((e) => e.type === "popup_shown")?.n ?? 0,
    closed: ev.find((e) => e.type === "popup_closed")?.n ?? 0,
    signups: sign.length,
    orders: ord[0]?.n ?? 0,
    revenue: Number(ord[0]?.revenue ?? 0),
    topProducts: [...prod.entries()].map(([slug, signups]) => ({ slug, signups })).sort((a, b) => b.signups - a.signups).slice(0, 6),
    daily,
  };
}
