import Link from "next/link";
import type { PopupResults } from "@/lib/popup/results";
import { glassCard } from "../../glass";

const RANGES: { id: string; label: string; days: number | null }[] = [
  { id: "7", label: "7 days", days: 7 },
  { id: "30", label: "30 days", days: 30 },
  { id: "90", label: "90 days", days: 90 },
  { id: "all", label: "All time", days: null },
];

/** Results of the popup: how many saw it, how many signed up, and what the codes brought in. Read-only. */
export default function PopupResultsCard({ r, range }: { r: PopupResults; range: string }) {
  const rate = r.shown > 0 ? Math.min(100, (r.signups / r.shown) * 100) : null;
  const max = Math.max(1, ...r.daily.map((d) => d.signups));
  const stats = [
    { label: "Saw the popup", value: r.shown.toLocaleString("en-US"), note: r.shown === 0 ? "Counts once the database update is done" : null },
    { label: "Signed up", value: r.signups.toLocaleString("en-US"), note: rate === null ? null : `${rate.toFixed(1)}% of those who saw it` },
    { label: "Closed it", value: r.closed.toLocaleString("en-US"), note: null },
    { label: "Orders with a code", value: r.orders.toLocaleString("en-US"), note: r.orders > 0 ? `IQD ${r.revenue.toLocaleString("en-US")} in sales` : "Paid orders that used a popup code" },
  ];
  return (
    <section className="mb-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Results</h2>
        <div className="flex gap-1.5">
          {RANGES.map((x) => (
            <Link key={x.id} href={`/admin/popup?range=${x.id}`} scroll={false} className={`flex h-9 items-center rounded-full px-3.5 text-xs font-semibold ${range === x.id ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "bg-slate-200/70 text-slate-700 dark:bg-slate-700/60 dark:text-slate-200"}`}>{x.label}</Link>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className={`${glassCard} p-4`}>
            <p className="text-xs text-slate-500 dark:text-slate-400">{s.label}</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">{s.value}</p>
            {s.note && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{s.note}</p>}
          </div>
        ))}
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div className={`${glassCard} p-4`}>
          <p className="mb-3 text-sm font-medium text-slate-900 dark:text-slate-100">Signups, last 14 days</p>
          <div className="flex h-24 items-end gap-1" role="img" aria-label="Signups per day">
            {r.daily.map((d) => (
              <div key={d.day} title={`${d.day}: ${d.signups}`} className="flex-1 rounded-t bg-sky-400/80 dark:bg-sky-300/70" style={{ height: `${Math.max(d.signups > 0 ? 8 : 2, (d.signups / max) * 100)}%` }} />
            ))}
          </div>
        </div>
        <div className={`${glassCard} p-4`}>
          <p className="mb-3 text-sm font-medium text-slate-900 dark:text-slate-100">Products people were looking at</p>
          {r.topProducts.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">No signups yet.</p>
          ) : (
            <ul className="space-y-1.5 text-sm">
              {r.topProducts.map((p) => (
                <li key={p.slug} className="flex items-center justify-between gap-3 text-slate-700 dark:text-slate-200"><span className="truncate">{p.slug}</span><span className="font-semibold tabular-nums">{p.signups}</span></li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
