import type { Metadata } from "next";
import { glassCard } from "../../glass";

export const metadata: Metadata = { title: "Pre-orders" };

/**
 * Placeholder while the private pre-order page is being designed. Nothing
 * here reads or writes any data — it only explains what's coming, and the
 * controls shown are deliberately inert (see the opacity + disabled
 * button). The real feature gets built behind this page later.
 */
const PLANNED = [
  ["Private link per customer", "One link for each customer, tied to their phone number, that expires on a date you choose."],
  ["10,000 IQD off", "The discount is applied by the server, so it can't be changed in the browser."],
  ["One use only", "Single-use or limited. You'll see which links were opened, used, or expired."],
  ["Send by WhatsApp", "Copy the link, or send it through the chat tool once that's connected."],
];

export default function PreOrdersPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Pre-orders</h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Private pre-order links.</p>

      <div className={`mt-6 rounded-[28px] p-7 ${glassCard}`}>
        <span className="inline-flex rounded-full bg-red-500/10 px-3.5 py-1.5 text-sm font-bold text-red-600 dark:bg-red-400/15 dark:text-red-300">
          Under maintenance
        </span>
        <h2 className="mt-4 max-w-2xl text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
          Private pre-order links are being designed.
        </h2>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-slate-500 dark:text-slate-400">
          This page stays locked until the pre-order page looks right. Nothing can be created or sent from here yet.
          This is what it will do.
        </p>

        <div className="mt-6 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          {PLANNED.map(([title, body]) => (
            <div key={title} className="rounded-3xl bg-slate-100/70 p-5 dark:bg-white/5">
              <p className="font-bold text-slate-900 dark:text-slate-100">{title}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-500 dark:text-slate-400">{body}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap gap-2.5 opacity-50" aria-hidden="true">
          <div className="flex h-11 items-center rounded-full border border-dashed border-slate-400 px-5 text-sm text-slate-500">
            Customer phone number
          </div>
          <button
            type="button"
            disabled
            tabIndex={-1}
            className="h-11 cursor-not-allowed rounded-full bg-slate-900 px-6 text-sm font-bold text-white dark:bg-slate-100 dark:text-slate-900"
          >
            Create link (locked)
          </button>
        </div>
      </div>
    </div>
  );
}
