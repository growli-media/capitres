"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { DownloadSimple, Trash } from "@phosphor-icons/react";
import { customerName, customerAddress, type Order } from "@/lib/orders/order-helpers";
import { PAID_STATUSES, FAILED_STATUSES } from "@/lib/admin/queries-shared";
import { formatIQD } from "@/lib/money";
import { markOrderDeliveredAction, getOrdersForRangeAction, deleteOrderAction } from "./actions";
import CancelOrderButton from "./CancelOrderButton";
import NoteButton from "./NoteButton";
import RecentlyDeletedPanel from "./RecentlyDeletedPanel";
import TimeRangeSlider from "../components/TimeRangeSlider";
import { useAdminToast } from "../components/AdminToastProvider";
import { downloadCsv } from "../components/csv";
import { DEFAULT_TIME_RANGE_VALUE, type TimeRangeValue } from "@/lib/admin/time-range";
import { glassButtonSecondary, glassCard, glassTone } from "../../glass";

function StatusBadge({ status }: { status: string }) {
  const isPaid = (PAID_STATUSES as readonly string[]).includes(status);
  const isFailed = (FAILED_STATUSES as readonly string[]).includes(status);
  const cls = isPaid ? glassTone.success : isFailed ? glassTone.danger : glassTone.warning;
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${cls}`}>
      {status}
    </span>
  );
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function OrdersView({
  initial,
  openOnly = false,
}: {
  initial: Order[];
  /** True for the dashboard's "Open orders" bubble link (?status=open) —
   * this view isn't time-scoped, so the range slider (which would
   * silently replace it with a range-filtered fetch) is hidden rather
   * than shown alongside a list it doesn't control. */
  openOnly?: boolean;
}) {
  const [range, setRange] = useState<TimeRangeValue>(DEFAULT_TIME_RANGE_VALUE);
  const [orders, setOrders] = useState<Order[]>(initial);
  const [isPending, startTransition] = useTransition();
  const showToast = useAdminToast();

  function handleChange(value: TimeRangeValue) {
    setRange(value);
    startTransition(async () => {
      setOrders(await getOrdersForRangeAction(value));
    });
  }

  function handleDelete(ref: string) {
    setOrders((prev) => prev.filter((o) => o.ref !== ref));
    startTransition(async () => {
      await deleteOrderAction(ref);
      showToast("Order deleted");
    });
  }

  function handleMarkDelivered(ref: string) {
    // Optimistic, matching handleDelete below: in the "open orders" view
    // a delivered order no longer belongs in the list at all; in the
    // normal view it stays put but its badge should flip immediately
    // rather than waiting on a manual refresh.
    setOrders((prev) =>
      openOnly
        ? prev.filter((o) => o.ref !== ref)
        : prev.map((o) => (o.ref === ref ? { ...o, status: "Delivered" } : o)),
    );
    startTransition(async () => {
      await markOrderDeliveredAction(ref);
      showToast("Order marked as delivered");
    });
  }

  function handleRestored() {
    startTransition(async () => {
      setOrders(await getOrdersForRangeAction(range));
    });
  }

  return (
    <div>
      {openOnly ? (
        <Link
          href="/admin/orders"
          className="text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
        >
          ← All orders
        </Link>
      ) : (
        <TimeRangeSlider value={range} onChange={handleChange} pending={isPending} />
      )}
      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {openOnly ? `${orders.length} awaiting delivery.` : `${orders.length} in this range.`}
        </p>
        {orders.length > 0 && (
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                `capitres-orders-${new Date().toISOString().slice(0, 10)}.csv`,
                orders.map((o) => ({
                  ref: o.ref,
                  date: o.createdAt,
                  customer: customerName(o.customer),
                  phone: o.customer.phone ?? "",
                  status: o.status,
                  items: o.lines.reduce((n, l) => n + l.qty, 0),
                  totalIQD: o.totals.total,
                })),
              )
            }
            className={`flex h-9 shrink-0 cursor-pointer items-center gap-1.5 px-3 text-xs font-semibold text-slate-700 dark:text-slate-300 ${glassButtonSecondary}`}
          >
            <DownloadSimple size={14} aria-hidden="true" />
            Export CSV
          </button>
        )}
      </div>

      {orders.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-slate-300 py-16 text-center dark:border-slate-700">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {openOnly ? "Nothing awaiting delivery — you're all caught up." : "No orders in this range."}
          </p>
        </div>
      ) : (
        <div className={`transition-opacity ${isPending ? "opacity-60" : ""}`}>
          {/* Mobile: stacked cards, no horizontal scroll */}
          <div className="mt-6 space-y-3 md:hidden">
            {orders.map((o) => (
              <div key={o.ref} className={`p-4 ${glassCard}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      href={`/admin/orders/${o.ref}`}
                      className="font-mono text-xs font-medium text-slate-900 hover:underline dark:text-slate-100"
                    >
                      {o.ref}
                    </Link>
                    <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">{formatDate(o.createdAt)}</p>
                  </div>
                  <StatusBadge status={o.status} />
                </div>
                <div className="mt-3">
                  <Link
                    href={`/admin/orders/${o.ref}`}
                    className="font-medium text-slate-900 hover:underline dark:text-slate-100"
                  >
                    {customerName(o.customer)}
                  </Link>
                  <div className="text-xs text-slate-400 dark:text-slate-500" dir="ltr">
                    {o.customer.phone}
                  </div>
                  {customerAddress(o.customer) && (
                    <div className="text-xs text-slate-400 dark:text-slate-500">
                      {customerAddress(o.customer)}
                    </div>
                  )}
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="text-sm text-slate-600 dark:text-slate-400">
                    {o.lines.reduce((n, l) => n + l.qty, 0)} items —{" "}
                    <span className="price font-medium text-slate-900 dark:text-slate-100">
                      {formatIQD(o.totals.total, "en")}
                    </span>
                    {o.totals.deposit ? <span className="ms-2 text-xs text-amber-700 dark:text-amber-400">deposit {formatIQD(o.totals.deposit, "en")} · collect {formatIQD(o.totals.rest ?? 0, "en")}</span> : null}
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <NoteButton orderRef={o.ref} initialNote={o.adminNote ?? null} />
                  {o.status === "CashOnDelivery" && (
                    <button
                      type="button"
                      onClick={() => handleMarkDelivered(o.ref)}
                      className="rounded-full bg-slate-900/90 px-3 py-1.5 text-xs font-semibold text-white shadow-sm backdrop-blur-md transition-colors hover:bg-slate-800 dark:bg-white/90 dark:text-slate-900 dark:hover:bg-white"
                    >
                      Mark as delivered
                    </button>
                  )}
                  <CancelOrderButton orderRef={o.ref} status={o.status} />
                  <button
                    type="button"
                    onClick={() => handleDelete(o.ref)}
                    aria-label="Delete order"
                    title="Delete order"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-slate-500 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                  >
                    <Trash size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop: table */}
          <div className={`mt-6 hidden overflow-hidden md:block ${glassCard}`}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400 dark:border-slate-800 dark:text-slate-500">
                    <th className="px-4 py-3 text-start font-medium whitespace-nowrap">Order</th>
                    <th className="px-4 py-3 text-start font-medium whitespace-nowrap">Date</th>
                    <th className="px-4 py-3 text-start font-medium whitespace-nowrap">Customer</th>
                    <th className="px-4 py-3 text-start font-medium whitespace-nowrap">Items</th>
                    <th className="px-4 py-3 text-start font-medium whitespace-nowrap">Total</th>
                    <th className="px-4 py-3 text-start font-medium whitespace-nowrap">Status</th>
                    <th className="px-4 py-3 text-start font-medium" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {orders.map((o) => (
                    <tr key={o.ref}>
                      <td className="px-4 py-3 font-mono text-xs font-medium whitespace-nowrap text-slate-900 dark:text-slate-100">
                        <Link href={`/admin/orders/${o.ref}`} className="hover:underline">
                          {o.ref}
                        </Link>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-500 dark:text-slate-400">{formatDate(o.createdAt)}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Link
                          href={`/admin/orders/${o.ref}`}
                          className="font-medium text-slate-900 hover:underline dark:text-slate-100"
                        >
                          {customerName(o.customer)}
                        </Link>
                        <div className="text-xs text-slate-400 dark:text-slate-500" dir="ltr">
                          {o.customer.phone}
                        </div>
                        {customerAddress(o.customer) && (
                          <div className="text-xs text-slate-400 dark:text-slate-500">
                            {customerAddress(o.customer)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-600 dark:text-slate-400">
                        {o.lines.reduce((n, l) => n + l.qty, 0)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="price font-medium text-slate-900 dark:text-slate-100">
                          {formatIQD(o.totals.total, "en")}
                        </span>
                        {o.totals.deposit ? <span className="block text-[11px] text-amber-700 dark:text-amber-400">deposit {formatIQD(o.totals.deposit, "en")} · collect {formatIQD(o.totals.rest ?? 0, "en")}</span> : null}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusBadge status={o.status} />
                      </td>
                      <td className="px-4 py-3 text-end whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <NoteButton orderRef={o.ref} initialNote={o.adminNote ?? null} />
                          {o.status === "CashOnDelivery" && (
                            <button
                              type="button"
                              onClick={() => handleMarkDelivered(o.ref)}
                              className="rounded-full bg-slate-900/90 px-3 py-1.5 text-xs font-semibold text-white shadow-sm backdrop-blur-md transition-colors hover:bg-slate-800 dark:bg-white/90 dark:text-slate-900 dark:hover:bg-white"
                            >
                              Mark as delivered
                            </button>
                          )}
                          <CancelOrderButton orderRef={o.ref} status={o.status} />
                          <button
                            type="button"
                            onClick={() => handleDelete(o.ref)}
                            aria-label="Delete order"
                            title="Delete order"
                            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-slate-500 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                          >
                            <Trash size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <RecentlyDeletedPanel onRestored={handleRestored} />
    </div>
  );
}
