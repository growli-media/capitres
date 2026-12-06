"use client";

import { useMemo, useState } from "react";
import { Basket, Cursor, Lightning, Eye, InstagramLogo, MagnifyingGlass, Receipt, House, Path } from "@phosphor-icons/react";
import { fmtDuration, summarize, type Session, type Step } from "@/lib/analytics/sessions";
import { glassCard } from "../../glass";

type F = "all" | "instagram" | "cart" | "bought";
const FILTERS: { id: F; label: string }[] = [{ id: "all", label: "All sessions" }, { id: "instagram", label: "From Instagram" }, { id: "cart", label: "Added to cart" }, { id: "bought", label: "Bought" }];

const ICON: Record<Step["kind"], typeof Eye> = { landing: House, page: Cursor, product: Eye, cart: Basket, action: Lightning, order: Receipt };
const DOT: Record<Step["kind"], string> = { landing: "bg-sky-500", page: "bg-slate-400", product: "bg-indigo-500", cart: "bg-amber-500", action: "bg-violet-500", order: "bg-emerald-500" };

const fmtWhen = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const offset = (ms: number) => { const s = Math.round(ms / 1000); return `+${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

export default function SessionsView({ sessions, sample = false }: { sessions: Session[]; sample?: boolean }) {
  const [f, setF] = useState<F>("all");
  const [q, setQ] = useState("");
  const list = useMemo(() => sessions.filter((s) => (f === "all" ? true : f === "instagram" ? s.sourceKind === "instagram" : f === "cart" ? s.addedToCart : !!s.orderRef) && (q.trim() === "" || JSON.stringify([s.source, s.where, s.products, s.steps.map((x) => x.label)]).toLowerCase().includes(q.trim().toLowerCase()))), [sessions, f, q]);
  const sum = useMemo(() => summarize(sessions), [sessions]);
  const pct = (n: number) => (sum.total ? Math.round((n / sum.total) * 100) : 0);

  const funnel = [
    { label: "Sessions", n: sum.total, p: 100 },
    { label: "Looked at a product", n: sum.withProduct, p: pct(sum.withProduct) },
    { label: "Added to cart", n: sum.cart, p: pct(sum.cart) },
    { label: "Placed an order", n: sum.bought, p: pct(sum.bought) },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[["Sessions", String(sum.total)], ["Average length", fmtDuration(sum.avgMs)], ["Pages per session", sum.avgPages.toFixed(1)], ["Left after 1 page", `${sum.bounce}%`]].map(([k, v]) => (
          <div key={k} className={`${glassCard} p-4`}><p className="text-xs text-slate-500 dark:text-slate-400">{k}</p><p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">{v}</p></div>
        ))}
      </div>

      <section className={`${glassCard} p-5`}>
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Where sessions drop off</h2>
        <div className="mt-3 space-y-2.5">
          {funnel.map((x) => (
            <div key={x.label}>
              <div className="mb-1 flex justify-between text-xs"><span className="text-slate-600 dark:text-slate-300">{x.label}</span><span className="font-semibold text-slate-900 tabular-nums dark:text-slate-100">{x.n} <span className="font-normal text-slate-500">({x.p}%)</span></span></div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-900/8 dark:bg-white/10"><div className="h-full rounded-full bg-[#1B3445] dark:bg-[#8FC7EF]" style={{ width: `${x.p}%` }} /></div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {FILTERS.map((x) => <button key={x.id} type="button" aria-pressed={f === x.id} onClick={() => setF(x.id)} className={`h-8 cursor-pointer rounded-full px-3.5 text-xs font-medium ${f === x.id ? "bg-[#1B3445] text-white dark:bg-[#8FC7EF] dark:text-[#0B1620]" : "bg-white/40 text-slate-600 dark:bg-white/10 dark:text-slate-300"}`}>{x.label}</button>)}
          <label className="ms-auto flex h-8 items-center gap-2 rounded-full bg-white/40 px-3 text-xs text-slate-600 dark:bg-white/10 dark:text-slate-300"><MagnifyingGlass size={13} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search product, place, source" aria-label="Search sessions" className="w-44 bg-transparent outline-none placeholder:text-slate-400" /></label>
        </div>

        {list.length === 0 ? (
          <div className={`${glassCard} p-8 text-center text-sm text-slate-500 dark:text-slate-400`}>{sessions.length === 0 ? "No visits recorded in the last 14 days." : "No sessions match."}</div>
        ) : (
          <ul className="space-y-3">
            {list.slice(0, 60).map((s) => (
              <li key={s.id} className={`${glassCard} overflow-hidden`}>
                <details className="group">
                  <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-2 p-4">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${s.sourceKind === "instagram" ? "bg-gradient-to-br from-fuchsia-500 to-orange-400 text-white" : "bg-slate-900/8 text-slate-600 dark:bg-white/10 dark:text-slate-300"}`}>{s.sourceKind === "instagram" ? <InstagramLogo size={18} /> : <Path size={18} />}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">{s.source}{s.returning ? "" : " → "}<span className="font-normal text-slate-600 dark:text-slate-300">{s.returning ? ` · ${s.steps[0]?.label}` : s.steps[0]?.label}</span></span>
                      <span className="block text-xs text-slate-500 dark:text-slate-400">{fmtWhen(s.start)} · {s.where} · {s.device}</span>
                    </span>
                    <span className="flex flex-wrap items-center gap-1.5 text-xs">
                      <b className="rounded-full bg-slate-900/8 px-2.5 py-1 font-semibold text-slate-700 tabular-nums dark:bg-white/10 dark:text-slate-200">{fmtDuration(s.durationMs)}</b>
                      <span className="rounded-full bg-slate-900/8 px-2.5 py-1 text-slate-700 dark:bg-white/10 dark:text-slate-200">{s.pages} page{s.pages === 1 ? "" : "s"}</span>
                      {s.addedToCart && <span className="rounded-full bg-amber-500/15 px-2.5 py-1 font-semibold text-amber-700 dark:text-amber-300">Cart</span>}
                      {s.orderRef && <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 font-semibold text-emerald-700 dark:text-emerald-300">Bought</span>}
                    </span>
                  </summary>
                  <ol className="border-t border-white/30 px-4 py-4 dark:border-white/10">
                    {s.steps.map((st, i) => {
                      const I = ICON[st.kind];
                      return (
                        <li key={i} className="relative flex gap-3 pb-4 last:pb-0">
                          {i < s.steps.length - 1 && <span className="absolute start-[13px] top-7 bottom-0 w-px bg-slate-900/10 dark:bg-white/12" />}
                          <span className={`z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white ${DOT[st.kind]}`}><I size={14} /></span>
                          <div className="min-w-0 flex-1 pt-0.5">
                            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{st.label}</p>
                            <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">{offset(st.offsetMs)} in{st.dwellMs !== null && st.kind !== "order" ? ` · stayed ${fmtDuration(st.dwellMs)}` : st.kind === "order" ? "" : " · last page seen"}{st.scroll ? ` · scrolled ${st.scroll}%` : ""}</p>
                            {!!st.clicks?.length && (
                              <p className="mt-1.5 flex flex-wrap gap-1">
                                {st.clicks.slice(0, 8).map((c, k) => <span key={k} className="rounded-full bg-slate-900/8 px-2 py-0.5 text-[11px] text-slate-600 dark:bg-white/10 dark:text-slate-300">tapped {c}</span>)}
                                {st.clicks.length > 8 && <span className="px-1 text-[11px] text-slate-400">+{st.clicks.length - 8} more</span>}
                              </p>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </details>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">{sample ? "Sample sessions, not real visitors. " : ""}A session ends after 30 minutes of silence. Taps, scrolling and the real time on each page show once detailed tracking is switched on; without it the last page of a session shows as &ldquo;last page seen&rdquo;. Typed text (names, phones, emails) is never recorded. Private links are not recorded.</p>
      </section>
    </div>
  );
}
