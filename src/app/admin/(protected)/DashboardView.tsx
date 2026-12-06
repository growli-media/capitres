"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  CurrencyCircleDollar,
  Receipt,
  ChartLineUp,
  ShoppingCartSimple,
  Truck,
  CaretRight,
  GlobeHemisphereWest,
  Star,
  TShirt,
} from "@phosphor-icons/react";
import TimeRangeSlider from "./components/TimeRangeSlider";
import { KpiCard } from "./components/KpiCard";
import { getDashboardForRangeAction, type DashboardRangeResult } from "./dashboard-actions";
import { DEFAULT_TIME_RANGE_VALUE, type TimeRangeValue } from "@/lib/admin/time-range";
import { customerName } from "@/lib/orders/order-helpers";
import { formatIQD } from "@/lib/money";
import { glassCard as cardClass } from "../glass";

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Same slider-scopes-everything-below pattern as RevenueView.tsx — one
 * Server Action call per range change, previous render dimmed while
 * pending instead of a skeleton. */
export default function DashboardView({
  initial,
  openOrdersCount,
  visitsToday,
}: {
  initial: DashboardRangeResult;
  /** Cash on Delivery orders still awaiting the "Mark as delivered"
   * action — a live to-do count, not scoped to the time-range slider
   * below (an old undelivered order is just as "still to do" today). */
  openOrdersCount: number;
  /** Always "today," regardless of the range slider — same reasoning as
   * openOrdersCount above (a glance number, not a report). The
   * Analytics page itself has its own slider for any other window. */
  visitsToday: number;
}) {
  const [range, setRange] = useState<TimeRangeValue>(DEFAULT_TIME_RANGE_VALUE);
  const [data, setData] = useState<DashboardRangeResult>(initial);
  const [isPending, startTransition] = useTransition();

  function handleChange(value: TimeRangeValue) {
    setRange(value);
    startTransition(async () => {
      setData(await getDashboardForRangeAction(value));
    });
  }

  const { kpis, kpiDeltas, abandonedCount, recentOrders, topProducts, shippingMethods, funnel, stock } = data;
  const maxShippingCount = Math.max(1, ...shippingMethods.map((m) => m.count));

  return (
    <div>
      <TimeRangeSlider value={range} onChange={handleChange} pending={isPending} />

      <div className={`mt-6 grid grid-cols-2 gap-4 transition-opacity lg:grid-cols-3 2xl:grid-cols-6 ${isPending ? "opacity-60" : ""}`}>
        <KpiCard
          icon={Truck}
          label="Open orders"
          value={String(openOrdersCount)}
          href="/admin/orders?status=open"
          tone={openOrdersCount > 0 ? "alert" : undefined}
        />
        <KpiCard
          icon={GlobeHemisphereWest}
          label="Visits today"
          value={String(visitsToday)}
          href="/admin/analytics"
        />
        <KpiCard
          icon={CurrencyCircleDollar}
          label="Revenue"
          value={formatIQD(kpis.revenue, "en")}
          delta={kpiDeltas?.revenue}
          accent
          amount
        />
        <KpiCard
          icon={Receipt}
          label="Paid orders"
          value={String(kpis.orderCount)}
          delta={kpiDeltas?.orderCount}
        />
        <KpiCard
          icon={ChartLineUp}
          label="Avg. order value"
          value={formatIQD(kpis.aov, "en")}
          delta={kpiDeltas?.aov}
          amount
        />
        <KpiCard
          icon={ShoppingCartSimple}
          label="Abandoned carts"
          value={String(abandonedCount)}
          href="/admin/abandoned"
          tone={abandonedCount > 0 ? "alert" : undefined}
          delta={kpiDeltas?.abandonedCount}
          invertDelta
        />
      </div>


      <div className={`mt-6 grid gap-4 transition-opacity lg:grid-cols-3 ${isPending ? "opacity-60" : ""}`}>
        <div className={`p-5 lg:col-span-2 ${cardClass} !rounded-[28px]`}>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">From visit to paid order</h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Distinct visitors at each step in this range. Paid orders are counted from orders, not visitors.
          </p>
          <div className="mt-4 space-y-3.5">
            {[
              { label: "Visited the shop", n: funnel.visitors },
              { label: "Looked at a product", n: funnel.viewedProduct },
              { label: "Added to cart", n: funnel.addedToCart },
              { label: "Paid orders", n: kpis.orderCount },
            ].map((step) => (
              <div key={step.label}>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span className="font-medium text-slate-900 dark:text-slate-100">{step.label}</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {step.n.toLocaleString("en-US")}
                    {funnel.visitors > 0 ? ` · ${((step.n / funnel.visitors) * 100).toFixed(1)}%` : ""}
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                  <div
                    className="h-full rounded-full bg-[#2A4A61] dark:bg-[#8FC7EF]"
                    style={{ width: `${funnel.visitors > 0 ? Math.min(100, Math.max(step.n > 0 ? 2 : 0, (step.n / funnel.visitors) * 100)) : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className={`p-5 ${cardClass} !rounded-[28px]`}>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Needs attention</h2>
            <ul className="mt-3 space-y-2">
              {[
                { href: "/admin/orders?status=open", n: openOrdersCount, text: "open orders to ship", Icon: Truck },
                { href: "/admin/abandoned", n: abandonedCount, text: "abandoned carts", Icon: ShoppingCartSimple },
                { href: "/admin/reviews", n: kpis.pendingReviews, text: "reviews waiting for approval", Icon: Star },
                { href: "/admin/products", n: stock.soldOutProducts, text: "products fully sold out", Icon: TShirt },
              ].map(({ href, n, text, Icon }) => (
                <li key={text}>
                  <Link
                    href={href}
                    className="flex items-center gap-3 rounded-2xl bg-slate-100/70 px-3.5 py-3 text-sm transition-colors hover:bg-slate-200/70 dark:bg-white/5 dark:hover:bg-white/10"
                  >
                    <Icon size={16} className="shrink-0 text-slate-500 dark:text-slate-400" />
                    <span className="text-slate-700 dark:text-slate-300">
                      <strong className={n > 0 ? "text-slate-900 dark:text-slate-100" : "text-slate-400 dark:text-slate-500"}>{n}</strong>{" "}
                      {text}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className={`p-5 ${cardClass} !rounded-[28px]`}>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Stock running low</h2>
            {stock.low.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Nothing is down to its last few.</p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm">
                {stock.low.map((item) => (
                  <li key={`${item.title}-${item.size}`} className="flex justify-between gap-3">
                    <span className="min-w-0 truncate text-slate-700 dark:text-slate-300">
                      {item.title}, {item.size}
                    </span>
                    <span className="shrink-0 font-semibold text-[#8A5A43] dark:text-[#E0AC92]">{item.stock} left</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <div className={`mt-8 grid gap-6 transition-opacity lg:grid-cols-3 ${isPending ? "opacity-60" : ""}`}>
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Recent orders</h2>
            <Link
              href="/admin/orders"
              className="flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
            >
              View all
              <CaretRight size={12} />
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <div className="mt-3 rounded-xl border border-dashed border-slate-300 py-10 text-center dark:border-slate-700">
              <p className="text-sm text-slate-500 dark:text-slate-400">No orders in this range.</p>
            </div>
          ) : (
            <>
              {/* Mobile: stacked rows, no horizontal scroll */}
              <div className={`mt-3 divide-y divide-slate-100 overflow-hidden md:hidden dark:divide-slate-800 ${cardClass}`}>
                {recentOrders.map((o) => (
                  <Link
                    key={o.ref}
                    href={`/admin/orders/${o.ref}`}
                    className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50/60 dark:hover:bg-slate-800/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                        {customerName(o.customer)}
                      </p>
                      <p className="font-mono text-xs text-slate-400 dark:text-slate-500">{o.ref}</p>
                    </div>
                    <div className="shrink-0 text-end">
                      <p className="amt font-medium text-slate-900 dark:text-slate-100">
                        {formatIQD(o.totals.total, "en")}
                      </p>
                      <p className="text-xs text-slate-400 dark:text-slate-500">{formatDate(o.createdAt)}</p>
                    </div>
                  </Link>
                ))}
              </div>

              {/* Desktop: table */}
              <div className={`mt-3 hidden overflow-hidden md:block ${cardClass}`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {recentOrders.map((o) => (
                        <tr key={o.ref}>
                          <td className="px-4 py-3 font-mono text-xs whitespace-nowrap text-slate-500 dark:text-slate-400">
                            <Link href={`/admin/orders/${o.ref}`} className="hover:underline">
                              {o.ref}
                            </Link>
                          </td>
                          <td className="px-4 py-3 font-medium whitespace-nowrap text-slate-900 dark:text-slate-100">
                            {customerName(o.customer)}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-slate-500 dark:text-slate-400">
                            {formatDate(o.createdAt)}
                          </td>
                          <td className="amt px-4 py-3 text-end font-medium whitespace-nowrap text-slate-900 dark:text-slate-100">
                            {formatIQD(o.totals.total, "en")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>

        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Top products</h2>
          {topProducts.length === 0 ? (
            <div className="mt-3 rounded-xl border border-dashed border-slate-300 py-10 text-center dark:border-slate-700">
              <p className="text-sm text-slate-500 dark:text-slate-400">No sales in this range.</p>
            </div>
          ) : (
            <div className="mt-3 space-y-2">
              {topProducts.map((p, i) => (
                <div
                  key={p.title}
                  className={`flex items-center justify-between px-4 py-3 ${cardClass}`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                      {i + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                        {p.title}
                      </p>
                      <p className="text-xs text-slate-400 dark:text-slate-500">{p.qty} sold</p>
                    </div>
                  </div>
                  <span className="amt price shrink-0 text-sm font-medium text-slate-900 dark:text-slate-100">
                    {formatIQD(p.revenue, "en")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className={`mt-8 transition-opacity ${isPending ? "opacity-60" : ""}`}>
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">International shipping</h2>
        {shippingMethods.length === 0 ? (
          <div className="mt-3 rounded-xl border border-dashed border-slate-300 py-10 text-center dark:border-slate-700">
            <p className="text-sm text-slate-500 dark:text-slate-400">No international orders in this range.</p>
          </div>
        ) : (
          <div className="mt-3 grid gap-2 lg:grid-cols-2">
            {shippingMethods.map((m) => {
              const isFallback = m.method === "Standard";
              const pct = Math.round((m.count / maxShippingCount) * 100);
              return (
                <div key={m.method} className={`flex items-center justify-between gap-4 px-4 py-3 ${cardClass}`}>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{m.method}</p>
                      {isFallback && (
                        <span className="rounded-full bg-amber-50/70 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-950/30 dark:text-amber-400">
                          No GES coverage
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full ${isFallback ? "bg-amber-400 dark:bg-amber-500" : "bg-slate-900 dark:bg-slate-100"}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                      {m.count} order{m.count === 1 ? "" : "s"}
                    </p>
                  </div>
                  <span className="amt price shrink-0 text-sm font-medium text-slate-900 dark:text-slate-100">
                    {formatIQD(m.revenue, "en")}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
