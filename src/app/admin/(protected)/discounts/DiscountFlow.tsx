import type { ReactNode } from "react";

/** "How it works" strip: IF these are true, THEN customers get this, DURING these dates. Shared by the list and the form so
 * every discount reads the same way, in plain words. */
export interface FlowParts {
  where: string;
  need: string[];
  get: string;
  when: string;
}

function Step({ n, title, tone, children }: { n: string; title: string; tone: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2 rounded-2xl border border-slate-200/70 bg-white/50 p-4 dark:border-white/10 dark:bg-white/5">
      <div className="flex items-center gap-2">
        <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${tone}`}>{n}</span>
        <span className="text-[11px] font-semibold tracking-[0.14em] text-slate-500 uppercase dark:text-slate-400">{title}</span>
      </div>
      <div className="space-y-1.5 text-sm text-slate-800 dark:text-slate-100">{children}</div>
    </div>
  );
}

const Tick = () => (
  <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" /></svg>
);

export default function DiscountFlow({ parts }: { parts: FlowParts }) {
  return (
    <div className="flex flex-col items-stretch gap-2 lg:flex-row lg:items-stretch">
      <Step n="1" title="Who" tone="bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-200">
        <p className="flex gap-2"><Tick />{parts.where}</p>
      </Step>
      <Step n="2" title="What they need" tone="bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-200">
        {parts.need.map((n) => <p key={n} className="flex gap-2"><Tick />{n}</p>)}
      </Step>
      <Step n="3" title="What they get" tone="bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200">
        <p className="text-lg font-bold">{parts.get}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">Applied by itself at checkout. No code to type.</p>
      </Step>
      <Step n="4" title="When" tone="bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-200">
        <p>{parts.when}</p>
      </Step>
    </div>
  );
}

const fmtDay = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export function flowParts(d: { region: "IQ" | "INTL" | null; minQty: number | null; minSubtotal: number | null; shippingPercent: number; startsAt: string | null; endsAt: string | null }): FlowParts {
  const need: string[] = [];
  if (d.minQty) need.push(`${d.minQty} or more pieces in total (any products, any sizes)`);
  if (d.minSubtotal) need.push(`A cart total of ${d.minSubtotal.toLocaleString("en-US")} IQD or more`);
  if (need.length === 0) need.push("Nothing extra: any order");
  return {
    where: d.region === "INTL" ? "Orders delivered outside Iraq" : d.region === "IQ" ? "Orders delivered inside Iraq" : "Every order, inside or outside Iraq",
    need,
    get: d.shippingPercent >= 100 ? "Free delivery" : `${d.shippingPercent}% off delivery`,
    when: d.startsAt && d.endsAt ? `From ${fmtDay(d.startsAt)} until the end of ${fmtDay(d.endsAt)}` : d.endsAt ? `Until the end of ${fmtDay(d.endsAt)}` : d.startsAt ? `From ${fmtDay(d.startsAt)}, no end date` : "Always on, no end date",
  };
}
