import type { Metadata } from "next";
import {
  CheckCircle,
  Clock,
  CurrencyCircleDollar,
  Eye,
  FileXls,
  Gift,
  LinkSimple,
  PaperPlaneTilt,
  UploadSimple,
  Wrench,
} from "@phosphor-icons/react/dist/ssr";
import { glassCard } from "../../glass";

export const metadata: Metadata = { title: "Pre-orders" };

/** Everything on this page is SAMPLE content (made-up names and numbers) so the finished feature can be seen
 * before it exists. Nothing here reads or writes any real data. */
const STATS = [
  { icon: LinkSimple, label: "Links sent", value: "128", note: "this month" },
  { icon: Eye, label: "Opened", value: "86%", note: "110 of 128" },
  { icon: CheckCircle, label: "Pre-orders placed", value: "47", note: "37% of sent" },
  { icon: CurrencyCircleDollar, label: "Pre-order revenue", value: "IQD 3,415,000", note: "after 10,000 IQD off", amount: true },
];

type Status = "Ordered" | "Opened" | "Sent" | "Expired";
const ROWS: { name: string; phone: string; code: string; status: Status; item: string; left: string }[] = [
  { name: "Ali H.", phone: "+964 750 ••• 4821", code: "p/k7Qm-3xRt9", status: "Ordered", item: "Iraq 84 Jersey · L", left: "—" },
  { name: "Zainab M.", phone: "+964 771 ••• 0937", code: "p/Vd2n-8LwPa", status: "Opened", item: "—", left: "2 days left" },
  { name: "Omar K.", phone: "+964 780 ••• 5512", code: "p/Qx9s-1HbEu", status: "Sent", item: "—", left: "6 days left" },
  { name: "Sara A.", phone: "+964 750 ••• 7706", code: "p/Mt4c-7ZyKo", status: "Ordered", item: "Heritage Tee · M", left: "—" },
  { name: "Hassan R.", phone: "+964 770 ••• 3349", code: "p/Ba6j-2NfWv", status: "Expired", item: "—", left: "Expired" },
  { name: "Noor T.", phone: "+964 782 ••• 1180", code: "p/Ge5w-9CqDx", status: "Opened", item: "—", left: "4 days left" },
];
const STATUS_STYLE: Record<Status, string> = {
  Ordered: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  Opened: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  Sent: "bg-slate-500/15 text-slate-600 dark:text-slate-300",
  Expired: "bg-red-500/15 text-red-600 dark:text-red-300",
};

const inputCls =
  "h-10 w-full cursor-not-allowed rounded-lg border border-slate-300/60 bg-white/40 px-3 text-sm text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-400";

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
          {/* New link */}
          <section className={`${glassCard} p-5`}>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Create a private link</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="block text-sm"><span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Customer name</span><input disabled placeholder="Ali H." className={inputCls} /></label>
              <label className="block text-sm"><span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">WhatsApp number</span><input disabled placeholder="+964 750 000 0000" className={inputCls} /></label>
              <label className="block text-sm"><span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Discount (IQD)</span><input disabled value="10,000" readOnly className={inputCls} /></label>
              <label className="block text-sm"><span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Link expires after</span><input disabled value="7 days" readOnly className={inputCls} /></label>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button type="button" disabled className="flex h-10 cursor-not-allowed items-center gap-2 rounded-full bg-[#1B3445]/50 px-6 text-sm font-semibold text-white"><PaperPlaneTilt size={15} /> Create &amp; send on WhatsApp</button>
              <span className="text-xs text-slate-500 dark:text-slate-400">Links open once per phone number, cannot be guessed, and stop working when they expire.</span>
            </div>
          </section>

          {/* Table */}
          <section className={`${glassCard} overflow-hidden`}>
            <div className="flex items-center justify-between px-5 pt-5 pb-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Private links</h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">Sample data</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-start text-[11px] tracking-wider text-slate-500 uppercase dark:text-slate-400">
                    <th className="px-5 py-2 text-start font-semibold">Customer</th>
                    <th className="px-3 py-2 text-start font-semibold">Link</th>
                    <th className="px-3 py-2 text-start font-semibold">Status</th>
                    <th className="px-3 py-2 text-start font-semibold">Chose</th>
                    <th className="px-5 py-2 text-start font-semibold">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map((r) => (
                    <tr key={r.code} className="border-t border-slate-300/30 dark:border-white/8">
                      <td className="px-5 py-3"><p className="font-medium text-slate-800 dark:text-slate-100">{r.name}</p><p className="text-xs text-slate-500 dark:text-slate-400">{r.phone}</p></td>
                      <td className="px-3 py-3 font-mono text-xs text-slate-500 dark:text-slate-400">{r.code}</td>
                      <td className="px-3 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLE[r.status]}`}>{r.status}</span></td>
                      <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{r.item}</td>
                      <td className="px-5 py-3 text-slate-500 dark:text-slate-400"><span className="inline-flex items-center gap-1"><Clock size={12} />{r.left}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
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
