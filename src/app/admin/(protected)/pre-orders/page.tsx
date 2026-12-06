import type { Metadata } from "next";
import {
  CheckCircle,
  Clock,
  CurrencyCircleDollar,
  Eye,
  FileXls,
  Gift,
  LinkSimple,
  UploadSimple,
  Wrench,
} from "@phosphor-icons/react/dist/ssr";
import { glassCard } from "../../glass";
import PreOrderTool from "./PreOrderTool";

export const metadata: Metadata = { title: "Pre-orders" };

/** Everything on this page is SAMPLE content (made-up names and numbers) so the finished feature can be seen
 * before it exists. Nothing here reads or writes any real data. */
const STATS = [
  { icon: LinkSimple, label: "Links sent", value: "128", note: "this month" },
  { icon: Eye, label: "Opened", value: "86%", note: "110 of 128" },
  { icon: CheckCircle, label: "Pre-orders placed", value: "47", note: "37% of sent" },
  { icon: CurrencyCircleDollar, label: "Pre-order revenue", value: "IQD 3,415,000", note: "after 10,000 IQD off", amount: true },
];

export default function PreOrdersPage() {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Pre-orders</h1>
        <span className="flex items-center gap-1.5 rounded-full bg-red-500/10 px-3 py-1 text-xs font-bold text-red-600 dark:bg-red-400/15 dark:text-red-300">
          <Wrench size={12} weight="bold" /> Under maintenance
        </span>
      </div>
      <p className="mt-1 max-w-3xl text-sm text-slate-500 dark:text-slate-400">
        Private, one-per-customer links tied to a phone number, expiring after a few days, with 10,000 IQD off and a
        fast checkout. <strong className="font-semibold">Everything below is sample content</strong> showing how the
        finished page will look. No real customers, links or numbers are used, and no buttons are active yet.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {STATS.map((s) => (
          <div key={s.label} className={`${glassCard} !rounded-[28px] p-5`}>
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
              <s.icon size={16} />
              <span className="text-xs font-medium tracking-wide uppercase">{s.label}</span>
            </div>
            <p className={`${s.amount ? "amt " : ""}mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100`}>{s.value}</p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{s.note}</p>
          </div>
        ))}
      </div>

      {/* Import */}
      <section className={`${glassCard} mt-6 flex flex-wrap items-center gap-5 p-5`}>
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#1B3445]/10 text-[#2A4A61] dark:bg-[#8FC7EF]/15 dark:text-[#8FC7EF]">
          <FileXls size={26} />
        </span>
        <div className="min-w-[14rem] flex-1">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Import customers from Wayl</h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Upload the Wayl customer sheet (Excel) and a private link is created for every phone number in it.
            Coming later: the upload is switched off until this feature goes live.
          </p>
        </div>
        <button type="button" disabled className="flex h-11 shrink-0 cursor-not-allowed items-center gap-2 rounded-full bg-[#1B3445]/50 px-6 text-sm font-semibold text-white">
          <UploadSimple size={16} /> Upload Excel sheet
        </button>
      </section>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <PreOrderTool />
        </div>

        {/* What the customer sees */}
        <aside className="xl:sticky xl:top-28 xl:self-start">
          <p className="mb-3 text-center text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">What the customer sees</p>
          <div className="mx-auto w-full max-w-[340px] overflow-hidden rounded-[2.4rem] border-[6px] border-[#0B1620] bg-gradient-to-b from-[#0f2230] to-[#06101a] px-6 pt-10 pb-8 text-white shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)]">
            <p className="text-center text-[11px] font-semibold tracking-[0.3em] text-[#8FC7EF] uppercase">Capitres · Private access</p>
            <h3 className="mt-4 text-center text-3xl leading-tight font-black tracking-tight">Ali, this one is yours first.</h3>
            <p className="mt-3 text-center text-sm text-white/70">The new drop is not public yet. Pre-order before anyone else and take <strong className="text-white">10,000 IQD off</strong>.</p>
            <div className="mt-6 flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-3 backdrop-blur-md">
              <div className="h-16 w-16 shrink-0 rounded-xl bg-gradient-to-br from-[#2A4A61] to-[#1B3445]" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">Iraq 84 Jersey</p>
                <p className="text-xs text-white/60">Sizes S – XXL</p>
                <p className="mt-1 text-sm font-bold">65,000 <span className="text-xs font-normal text-white/50 line-through">75,000</span> IQD</p>
              </div>
            </div>
            <div className="mt-5 flex items-center justify-center gap-2 text-xs text-[#8FC7EF]"><Clock size={14} /> Your link expires in 6 days</div>
            <div className="mt-5 flex h-12 items-center justify-center gap-2 rounded-full bg-[#8FC7EF] text-sm font-bold text-[#0B1620]"><Gift size={16} weight="bold" /> Pre-order now</div>
            <p className="mt-3 text-center text-[11px] text-white/45">Pay with Wayl in two taps. Your number is already filled in.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
