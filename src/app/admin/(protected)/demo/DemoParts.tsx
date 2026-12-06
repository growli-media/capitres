import Link from "next/link";
import { TrendDown, TrendUp } from "@phosphor-icons/react/dist/ssr";
import { glassCard } from "../../glass";

export const card = `${glassCard} !rounded-[28px]`;

export function Delta({ v, invert }: { v: number; invert?: boolean }) {
  const up = v >= 0;
  const good = invert ? !up : up;
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-semibold ${good ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
      {up ? <TrendUp size={12} weight="bold" /> : <TrendDown size={12} weight="bold" />}
      {up ? "+" : ""}{v}%
    </span>
  );
}

export function Tile({ label, value, delta, invert, accent, money }: { label: string; value: string; delta?: number; invert?: boolean; accent?: boolean; money?: boolean }) {
  return (
    <div className={`p-5 ${accent ? "rounded-[28px] border border-white/10 bg-gradient-to-br from-[#2A4A61] to-[#1B3445] text-white shadow-[0_18px_40px_-20px_rgba(27,52,69,0.8)]" : card}`}>
      <p className={`text-xs font-medium tracking-wide uppercase ${accent ? "text-white/75" : "text-slate-500 dark:text-slate-400"}`}>{label}</p>
      <div className="mt-2 flex flex-wrap items-baseline gap-2">
        <span className={`${money ? "amt " : ""}text-2xl font-bold tracking-tight ${accent ? "text-white" : "text-slate-900 dark:text-slate-100"}`}>{value}</span>
        {delta !== undefined && <Delta v={delta} invert={invert} />}
      </div>
    </div>
  );
}

/** Smooth area chart as inline SVG. */
export function AreaChart({ values, labels, height = 180 }: { values: number[]; labels?: string[]; height?: number }) {
  const w = 600;
  const max = Math.max(...values) * 1.1;
  const step = w / (values.length - 1);
  const pts = values.map((v, i) => [i * step, height - (v / max) * (height - 12) - 6] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  return (
    <div>
      <svg viewBox={`0 0 ${w} ${height}`} className="h-auto w-full" role="img" aria-label="Chart (sample data)">
        <defs>
          <linearGradient id="demoArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8FC7EF" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#8FC7EF" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1="0" x2={w} y1={height * f} y2={height * f} stroke="currentColor" strokeOpacity="0.08" />
        ))}
        <path d={`${line} L${w},${height} L0,${height} Z`} fill="url(#demoArea)" />
        <path d={line} fill="none" stroke="#5FB0E8" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      {labels && (
        <div className="mt-1 flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
          {labels.map((l) => <span key={l}>{l}</span>)}
        </div>
      )}
    </div>
  );
}

export function BarList({ items }: { items: { label: string; value: string; pct: number }[] }) {
  return (
    <ul className="space-y-3">
      {items.map((i) => (
        <li key={i.label}>
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-700 dark:text-slate-200">{i.label}</span>
            <span className="font-medium text-slate-900 dark:text-slate-100">{i.value}</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-500/15">
            <div className="h-full rounded-full bg-gradient-to-r from-[#5A7387] to-[#8FC7EF]" style={{ width: `${i.pct}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

const PILL: Record<string, string> = {
  green: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  blue: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  amber: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  red: "bg-red-500/15 text-red-600 dark:text-red-300",
  grey: "bg-slate-500/15 text-slate-600 dark:text-slate-300",
};
const WORD_TONE: Record<string, string> = {
  paid: "green", delivered: "green", live: "green", approved: "green", active: "green", answered: "green", published: "green", recovered: "green", owner: "green",
  shipped: "blue", processing: "blue", new: "blue", unread: "blue", scheduled: "blue", draft: "grey", archived: "grey", expired: "grey", member: "grey",
  pending: "amber", low: "amber", waiting: "amber", "in cart": "amber", reminded: "amber",
  refunded: "red", failed: "red", "sold out": "red", rejected: "red",
};
export function Pill({ text }: { text: string }) {
  const tone = WORD_TONE[text.toLowerCase()] ?? "grey";
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${PILL[tone]}`}>{text}</span>;
}

export function Stars({ n }: { n: number }) {
  return <span className="text-amber-500" aria-label={`${n} of 5`}>{"★".repeat(n)}<span className="text-slate-400/50">{"★".repeat(5 - n)}</span></span>;
}

export function DemoTable({ title, cols, rows }: { title: string; cols: { key: string; label: string; kind?: "text" | "money" | "pill" | "mono" | "stars" | "muted" }[]; rows: Record<string, string>[] }) {
  return (
    <section className={`${card} overflow-hidden`}>
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
        <span className="text-xs text-slate-500 dark:text-slate-400">{rows.length} shown · sample data</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-[11px] tracking-wider text-slate-500 uppercase dark:text-slate-400">
              {cols.map((c) => <th key={c.key} className="px-4 py-2 text-start font-semibold first:ps-5">{c.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t border-slate-300/30 dark:border-white/10">
                {cols.map((c) => {
                  const v = r[c.key] ?? "";
                  return (
                    <td key={c.key} className="px-4 py-3 first:ps-5">
                      {c.kind === "pill" ? <Pill text={v} /> : c.kind === "stars" ? <Stars n={Number(v)} /> :
                        <span className={c.kind === "money" ? "amt font-medium text-slate-900 dark:text-slate-100" : c.kind === "mono" ? "font-mono text-xs text-slate-500 dark:text-slate-400" : c.kind === "muted" ? "text-slate-500 dark:text-slate-400" : "text-slate-800 dark:text-slate-100"}>{v}</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function DemoBanner() {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-400/30 bg-violet-500/10 px-4 py-2.5 text-sm text-violet-800 dark:text-violet-200">
      <span><strong className="font-semibold">Demo mode.</strong> Every number, name and order on this page is made up, to show how the finished admin looks. Nothing here is real or saved.</span>
      <Link href="/admin" className="rounded-full bg-violet-600 px-4 py-1.5 text-xs font-semibold text-white">Back to the real admin</Link>
    </div>
  );
}
