"use client";

import { useState, useTransition } from "react";
import { glassCard, glassInput, glassButtonPrimary, glassButtonSecondary } from "../../glass";
import { saveExchangeRates } from "./actions";
import type { RateEntry } from "@/lib/fx";

const fmt = (n: number, d = 0) => n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

const USES = [
  "International shipping: the price is set in dollars and turned into dinars at checkout with the dollar rate.",
  "Product prices in $ and € for any product where you did not type a dollar or euro price yourself.",
  "The “about $” hints and the dollar view of the Revenue page.",
  "Not used for: dinar prices, saved orders, or what the customer already paid. Those never change.",
];

export default function ExchangeRatesForm({ initial, history }: { initial: { usd: number; eur: number }; history: RateEntry[] }) {
  const [usd, setUsd] = useState(String(initial.usd));
  const [eur, setEur] = useState(String(initial.eur));
  const [saved, setSaved] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const u = Number(usd);
  const e = Number(eur);
  const valid = Number.isFinite(u) && u >= 500 && u <= 5000 && Number.isFinite(e) && e >= 500 && e <= 6000;
  const dirty = valid && (u !== saved.usd || e !== saved.eur);
  const big = valid && (Math.abs(u - saved.usd) / saved.usd > 0.1 || Math.abs(e - saved.eur) / saved.eur > 0.1);
  const field = `h-12 w-full px-4 text-lg font-semibold tabular-nums ${glassInput}`;

  const save = () =>
    start(async () => {
      const r = await saveExchangeRates({ usd: u, eur: e });
      if (r.ok) { setSaved({ usd: u, eur: e }); setMsg({ ok: true, text: "Saved. Prices on the website follow the new rate within a minute." }); }
      else setMsg({ ok: false, text: r.error ?? "Could not save." });
    });

  const samples = [10_000, 25_000, 65_000, 100_000];
  return (
    <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
      <div className="space-y-5">
        <section className={`${glassCard} p-5`}>
          <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-100">Rates</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">1 US dollar ($) =</span>
              <div className="flex items-center gap-2"><input value={usd} onChange={(x) => { setUsd(x.target.value.replace(/[^\d.]/g, "")); setMsg(null); }} inputMode="decimal" aria-label="IQD per US dollar" className={field} dir="ltr" /><span className="text-sm text-slate-500">IQD</span></div>
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">1 euro (€) =</span>
              <div className="flex items-center gap-2"><input value={eur} onChange={(x) => { setEur(x.target.value.replace(/[^\d.]/g, "")); setMsg(null); }} inputMode="decimal" aria-label="IQD per euro" className={field} dir="ltr" /><span className="text-sm text-slate-500">IQD</span></div>
            </label>
          </div>
          {!valid && <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">Dollar: 500 to 5,000. Euro: 500 to 6,000.</p>}
          {big && <p role="status" className="mt-3 rounded-lg bg-amber-500/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-300">This is more than 10% away from the current rate. Check the number before you save.</p>}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button type="button" onClick={save} disabled={!dirty || pending} className={`${glassButtonPrimary} h-11 px-6 text-sm font-semibold`}>{pending ? "Saving..." : "Save rates"}</button>
            {dirty && <button type="button" onClick={() => { setUsd(String(saved.usd)); setEur(String(saved.eur)); setMsg(null); }} className={`${glassButtonSecondary} h-11 px-5 text-sm font-medium`}>Undo</button>}
            {msg && <span role="status" className={`text-sm font-medium ${msg.ok ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>{msg.text}</span>}
          </div>
        </section>

        <section className={`${glassCard} p-5`}>
          <h2 className="mb-1 text-base font-semibold text-slate-900 dark:text-slate-100">What that means</h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">Calculated live from the numbers above, before you save.</p>
          {valid ? (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  { k: "1 € in dollars", v: `$${fmt(e / u, 4)}` },
                  { k: "1 $ in euros", v: `€${fmt(u / e, 4)}` },
                  { k: "1,000 IQD", v: `$${fmt(1000 / u, 2)} · €${fmt(1000 / e, 2)}` },
                ].map((x) => (
                  <div key={x.k} className="rounded-xl bg-slate-900/5 px-4 py-3 dark:bg-white/5">
                    <p className="text-xs text-slate-500 dark:text-slate-400">{x.k}</p>
                    <p className="mt-0.5 text-base font-bold tabular-nums text-slate-900 dark:text-slate-100">{x.v}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-xs text-slate-500 dark:text-slate-400"><th className="py-2 text-start font-medium">Price in IQD</th><th className="py-2 text-start font-medium">In dollars</th><th className="py-2 text-start font-medium">In euros</th></tr></thead>
                  <tbody>
                    {samples.map((s) => (
                      <tr key={s} className="border-t border-slate-200/60 dark:border-slate-700/50">
                        <td className="py-2 font-medium tabular-nums text-slate-900 dark:text-slate-100">{fmt(s)}</td>
                        <td className="py-2 tabular-nums text-slate-700 dark:text-slate-200">${fmt(s / u, 2)}</td>
                        <td className="py-2 tabular-nums text-slate-700 dark:text-slate-200">€{fmt(s / e, 2)}</td>
                      </tr>
                    ))}
                    <tr className="border-t border-slate-200/60 dark:border-slate-700/50">
                      <td className="py-2 text-slate-500 dark:text-slate-400">Shipping abroad ($30)</td>
                      <td className="py-2 tabular-nums text-slate-700 dark:text-slate-200" colSpan={2}>{fmt(Math.round(30 * u))} IQD</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </>
          ) : <p className="text-sm text-slate-500">Enter both rates to see the conversions.</p>}
        </section>

        <section className={`${glassCard} p-5`}>
          <h2 className="mb-3 text-base font-semibold text-slate-900 dark:text-slate-100">Where the rate is used</h2>
          <ul className="list-disc space-y-1.5 ps-5 text-sm text-slate-600 dark:text-slate-300">{USES.map((x) => <li key={x}>{x}</li>)}</ul>
        </section>
      </div>

      <aside className={`${glassCard} h-fit p-5`}>
        <h2 className="mb-3 text-base font-semibold text-slate-900 dark:text-slate-100">History</h2>
        {history.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No changes yet. The starting rates are $1 = 1,310 IQD and €1 = 1,430 IQD.</p>
        ) : (
          <ul className="space-y-3">
            {history.map((h) => (
              <li key={h.at} className="border-b border-slate-200/60 pb-3 last:border-0 last:pb-0 dark:border-slate-700/50">
                <p className="text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">$1 = {fmt(h.usd, h.usd % 1 ? 2 : 0)} · €1 = {fmt(h.eur, h.eur % 1 ? 2 : 0)}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{when(h.at)} · {h.by}</p>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  );
}
