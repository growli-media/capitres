import "server-only";
import { sql } from "@/lib/db/client";
import { buildSessions, type RawEvent, type RawOrder, type RawVisit, type Session } from "@/lib/analytics/sessions";

/** Read-only: the last `days` days of visit events, grouped into sessions. Uses only the existing `visits`,
 * `visit_events` and `orders` tables, so it needs no schema change. */
export async function getSessions(days = 14): Promise<Session[]> {
  type Row = { visit_id: string; type: RawEvent["type"]; path: string | null; product_slug: string | null; at: string; detail: string | null };
  const notPrivate = "^/(en|ar|ku)/(o|pre-order)(/|$)";
  // The `detail` column only exists after the additive tracking update; until then fall back to the original columns.
  const rows = await sql<Row[]>`
    select visit_id, type, path, product_slug, occurred_at::text as at, detail
    from visit_events
    where (path is null or path !~ ${notPrivate})
      and occurred_at > now() - ${days} * interval '1 day'
    order by occurred_at desc
    limit 20000`.catch(() =>
    sql<Row[]>`
      select visit_id, type, path, product_slug, occurred_at::text as at, null::text as detail
      from visit_events
      where (path is null or path !~ ${notPrivate})
        and occurred_at > now() - ${days} * interval '1 day'
      order by occurred_at desc
      limit 8000`,
  );
  const ids = [...new Set(rows.map((r) => r.visit_id))];
  if (ids.length === 0) return [];
  const [vrows, orows] = await Promise.all([
    sql<{ id: string; referrer_source: RawVisit["referrerSource"]; referrer_host: string | null; utm_source: string | null; landing_path: string; country: string | null; city: string | null; user_agent: string | null }[]>`
      select id, referrer_source, referrer_host, utm_source, landing_path, country, city, user_agent from visits where id = any(${ids})`,
    sql<{ ref: string; visitor_id: string; at: string; status: string }[]>`
      select ref, visitor_id, created_at::text as at, status from orders where visitor_id = any(${ids}) and deleted_at is null`,
  ]);
  const visits: Record<string, RawVisit> = {};
  for (const v of vrows) visits[v.id] = { id: v.id, referrerSource: v.referrer_source, referrerHost: v.referrer_host, utmSource: v.utm_source, landingPath: v.landing_path, country: v.country, city: v.city, userAgent: v.user_agent };
  const events: Record<string, RawEvent[]> = {};
  for (const r of rows) (events[r.visit_id] ??= []).push({ type: r.type, path: r.path, productSlug: r.product_slug, at: r.at, detail: r.detail });
  const orders: RawOrder[] = orows.map((o) => ({ ref: o.ref, visitorId: o.visitor_id, at: o.at, status: o.status }));
  return buildSessions(events, visits, orders);
}
