import { AreaChart, BarList, DemoTable, Tile, card } from "./DemoParts";

const REVENUE = [310, 340, 295, 410, 520, 480, 455, 390, 430, 610, 580, 540, 495, 520, 660, 720, 690, 610, 575, 640, 780, 830, 760, 700, 745, 810, 905, 880, 820, 940];

const FUNNEL = [
  { label: "Visitors", value: "24,810", pct: 100 },
  { label: "Viewed a product", value: "9,320", pct: 38 },
  { label: "Added to cart", value: "2,140", pct: 9 },
  { label: "Paid order", value: "312", pct: 1.3 },
];

export default function DemoDashboard() {
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Dashboard</h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Last 30 days · revenue counts paid orders only.</p>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-3 2xl:grid-cols-6">
        <Tile label="Open orders" value="14" />
        <Tile label="Visits today" value="1,286" delta={12} />
        <Tile label="Revenue" value="IQD 18,640,000" delta={24} accent money />
        <Tile label="Paid orders" value="312" delta={18} />
        <Tile label="Avg. order value" value="IQD 59,700" delta={5} money />
        <Tile label="Abandoned carts" value="47" delta={-8} invert />
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section className={`${card} p-5`}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Revenue per day</h2>
            <span className="amt text-sm font-medium text-slate-500 dark:text-slate-400">IQD 18.6M total</span>
          </div>
          <AreaChart values={REVENUE} labels={["6 Nov", "13 Nov", "20 Nov", "27 Nov", "4 Dec"]} />
        </section>
        <section className={`${card} p-5`}>
          <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-100">From visit to paid order</h2>
          <BarList items={FUNNEL} />
          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">1.3% of visitors bought, up from 1.1% last month.</p>
        </section>
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-3">
        <section className={`${card} p-5`}>
          <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-100">Top products</h2>
          <BarList items={[
            { label: "Iraq 84 Jersey", value: "IQD 4.2M · 64 sold", pct: 100 },
            { label: "Heritage Tee", value: "IQD 3.1M · 71 sold", pct: 74 },
            { label: "90's Jacket", value: "IQD 2.6M · 40 sold", pct: 62 },
            { label: "Amo Baba Tee", value: "IQD 1.9M · 38 sold", pct: 45 },
            { label: "Iraq 70 Tee", value: "IQD 1.4M · 25 sold", pct: 33 },
          ]} />
        </section>
        <section className={`${card} p-5`}>
          <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-100">Where visitors come from</h2>
          <BarList items={[
            { label: "Instagram", value: "46%", pct: 46 },
            { label: "Direct", value: "21%", pct: 21 },
            { label: "WhatsApp", value: "14%", pct: 14 },
            { label: "Google", value: "11%", pct: 11 },
            { label: "TikTok", value: "8%", pct: 8 },
          ]} />
        </section>
        <section className={`${card} p-5`}>
          <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-100">Needs attention</h2>
          <ul className="space-y-3 text-sm">
            {[["14 orders", "waiting to be shipped", "bg-amber-500"], ["3 reviews", "waiting for approval", "bg-sky-500"], ["5 messages", "not answered yet", "bg-sky-500"], ["2 sizes", "almost sold out", "bg-red-500"], ["47 carts", "abandoned this month", "bg-slate-400"]].map(([a, b, c]) => (
              <li key={a} className="flex items-center gap-3"><span className={`h-2.5 w-2.5 shrink-0 rounded-full ${c}`} /><span className="font-semibold text-slate-900 dark:text-slate-100">{a}</span><span className="text-slate-500 dark:text-slate-400">{b}</span></li>
            ))}
          </ul>
        </section>
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <DemoTable
          title="Latest orders"
          cols={[{ key: "id", label: "Order", kind: "mono" }, { key: "who", label: "Customer" }, { key: "city", label: "City", kind: "muted" }, { key: "total", label: "Total", kind: "money" }, { key: "status", label: "Status", kind: "pill" }]}
          rows={[
            { id: "#CT-1042", who: "Ali H.", city: "Baghdad", total: "IQD 65,000", status: "Paid" },
            { id: "#CT-1041", who: "Zainab M.", city: "Erbil", total: "IQD 104,000", status: "Shipped" },
            { id: "#CT-1040", who: "Omar K.", city: "Basra", total: "IQD 55,000", status: "Processing" },
            { id: "#CT-1039", who: "Sara A.", city: "Sulaymaniyah", total: "IQD 140,000", status: "Delivered" },
            { id: "#CT-1038", who: "Hassan R.", city: "Mosul", total: "IQD 39,000", status: "Pending" },
          ]}
        />
        <section className={`${card} p-5`}>
          <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-100">Stock running low</h2>
          <ul className="space-y-3 text-sm">
            {[["Iraq 84 Jersey", "M", "2 left"], ["Heritage Tee", "L", "3 left"], ["90's Jacket", "XL", "1 left"], ["Amo Baba Tee", "S", "3 left"]].map(([p, s, n]) => (
              <li key={p + s} className="flex items-center justify-between"><span className="text-slate-800 dark:text-slate-100">{p} <span className="text-slate-500">· {s}</span></span><span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">{n}</span></li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
