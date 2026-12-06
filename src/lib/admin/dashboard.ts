import "server-only";
import { sql } from "@/lib/db/client";
import { PAID_STATUSES } from "./queries";

export interface DashboardKpis {
  revenue: number;
  orderCount: number;
  aov: number;
  pendingReviews: number;
}

export async function getDashboardKpis(start: Date | null = null, end: Date = new Date()): Promise<DashboardKpis> {
  const [orderRows, reviewRows] = await Promise.all([
    start
      ? sql<{ revenue: string; order_count: string }[]>`
          select coalesce(sum((totals->>'total')::int), 0)::text as revenue,
                 count(*)::text as order_count
          from orders
          where status = any(${PAID_STATUSES}) and deleted_at is null
            and created_at >= ${start} and created_at <= ${end}
        `
      : sql<{ revenue: string; order_count: string }[]>`
          select coalesce(sum((totals->>'total')::int), 0)::text as revenue,
                 count(*)::text as order_count
          from orders
          where status = any(${PAID_STATUSES}) and deleted_at is null and created_at <= ${end}
        `,
    sql<{ count: string }[]>`
      select count(*)::text as count from reviews where approved = false
    `,
  ]);
  const revenue = Number(orderRows[0]?.revenue ?? 0);
  const orderCount = Number(orderRows[0]?.order_count ?? 0);
  return {
    revenue,
    orderCount,
    aov: orderCount > 0 ? Math.round(revenue / orderCount) : 0,
    pendingReviews: Number(reviewRows[0]?.count ?? 0),
  };
}

export interface TopProduct {
  title: string;
  qty: number;
  revenue: number;
}

export async function getTopProducts(
  limit = 5,
  start: Date | null = null,
  end: Date = new Date(),
): Promise<TopProduct[]> {
  const rows = start
    ? await sql<{ title: string; qty: string; revenue: string }[]>`
        select
          line->>'title' as title,
          sum((line->>'qty')::int)::text as qty,
          sum((line->>'qty')::int * (line->>'unitAmount')::int)::text as revenue
        from orders, jsonb_array_elements(lines) as line
        where status = any(${PAID_STATUSES}) and deleted_at is null
          and created_at >= ${start} and created_at <= ${end}
        group by line->>'title'
        order by sum((line->>'qty')::int * (line->>'unitAmount')::int) desc
        limit ${limit}
      `
    : await sql<{ title: string; qty: string; revenue: string }[]>`
        select
          line->>'title' as title,
          sum((line->>'qty')::int)::text as qty,
          sum((line->>'qty')::int * (line->>'unitAmount')::int)::text as revenue
        from orders, jsonb_array_elements(lines) as line
        where status = any(${PAID_STATUSES}) and deleted_at is null and created_at <= ${end}
        group by line->>'title'
        order by sum((line->>'qty')::int * (line->>'unitAmount')::int) desc
        limit ${limit}
      `;
  return rows.map((r) => ({
    title: r.title,
    qty: Number(r.qty),
    revenue: Number(r.revenue),
  }));
}

export interface ShippingMethodStat {
  /** A real GES Express tier (Prime/Rapid/XLine/EcoLine), or "Standard"
   * for the legacy flat rate used when GES has no service for that
   * destination — see src/lib/shipping/constants.ts. A high count here
   * relative to the real tiers is a signal worth acting on: those are
   * destinations with no actual courier coverage. */
  method: string;
  count: number;
  /** Sum of totals.shipping (IQD) for orders using this method — what
   * shipping itself brought in, not the whole order. */
  revenue: number;
}

/** International shipping method breakdown for the Dashboard's shipping
 * section — paid orders only, same convention as every other Dashboard
 * number (getDashboardKpis/getTopProducts above). Domestic orders never
 * set shipping_method, so this is INTL-only without needing its own
 * region filter. */
export async function getShippingMethodBreakdown(
  start: Date | null = null,
  end: Date = new Date(),
): Promise<ShippingMethodStat[]> {
  const rows = start
    ? await sql<{ shipping_method: string; count: string; revenue: string }[]>`
        select shipping_method,
               count(*)::text as count,
               coalesce(sum((totals->>'shipping')::int), 0)::text as revenue
        from orders
        where status = any(${PAID_STATUSES}) and deleted_at is null
          and shipping_method is not null
          and created_at >= ${start} and created_at <= ${end}
        group by shipping_method
        order by count(*) desc
      `
    : await sql<{ shipping_method: string; count: string; revenue: string }[]>`
        select shipping_method,
               count(*)::text as count,
               coalesce(sum((totals->>'shipping')::int), 0)::text as revenue
        from orders
        where status = any(${PAID_STATUSES}) and deleted_at is null
          and shipping_method is not null and created_at <= ${end}
        group by shipping_method
        order by count(*) desc
      `;
  return rows.map((r) => ({
    method: r.shipping_method,
    count: Number(r.count),
    revenue: Number(r.revenue),
  }));
}

export interface FunnelCounts {
  /** Distinct visitors who loaded at least one page in the range. */
  visitors: number;
  viewedProduct: number;
  addedToCart: number;
}

/** Read-only: how many distinct visitors reached each storefront step in
 * the range (from visit_events, see schema.sql). The final step on the
 * Dashboard — paid orders — comes from getDashboardKpis, not here, so
 * it's counted the same way as every other order number. */
export async function getFunnelCounts(
  start: Date | null = null,
  end: Date = new Date(),
): Promise<FunnelCounts> {
  const from = start ?? new Date(0);
  const rows = await sql<{ visitors: string; viewed: string; added: string }[]>`
    select
      count(distinct visit_id)::text as visitors,
      count(distinct visit_id) filter (where type = 'product_view')::text as viewed,
      count(distinct visit_id) filter (where type = 'add_to_cart')::text as added
    from visit_events
    where occurred_at >= ${from} and occurred_at <= ${end}
      and (path is null or path !~ '^/(en|ar|ku)/(o|pre-order)(/|$)')
  `;
  return {
    visitors: Number(rows[0]?.visitors ?? 0),
    viewedProduct: Number(rows[0]?.viewed ?? 0),
    addedToCart: Number(rows[0]?.added ?? 0),
  };
}

export interface LowStockItem {
  title: string;
  size: string;
  stock: number;
}

export interface StockAlerts {
  /** Sizes with 1–3 left on live (non-archived) products. */
  low: LowStockItem[];
  /** Live products where every size is at 0. */
  soldOutProducts: number;
}

/** Read-only stock snapshot for the Dashboard. A size at exactly 0 is
 * deliberately NOT listed as "low": it's a normal way to show a size the
 * brand doesn't carry (it renders struck-out on the product page). */
export async function getStockAlerts(): Promise<StockAlerts> {
  const [low, soldOut] = await Promise.all([
    sql<{ title: string; size: string; stock: number }[]>`
      select p.title_en as title, v.size, v.stock
      from product_variants v
      join products p on p.id = v.product_id
      where not p.archived and v.stock between 1 and 3
      order by v.stock asc, p.title_en asc
      limit 6
    `,
    sql<{ count: string }[]>`
      select count(*)::text as count
      from products p
      where not p.archived
        and exists (select 1 from product_variants v where v.product_id = p.id)
        and not exists (select 1 from product_variants v where v.product_id = p.id and v.stock > 0)
    `,
  ]);
  return {
    low: low.map((r) => ({ title: r.title, size: r.size, stock: Number(r.stock) })),
    soldOutProducts: Number(soldOut[0]?.count ?? 0),
  };
}
