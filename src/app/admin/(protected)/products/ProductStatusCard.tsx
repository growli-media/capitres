"use client";

import { useState, useTransition } from "react";
import { PRODUCT_MODES, type ProductMode } from "@/lib/product-mode-shared";
import { setProductModeAction } from "./actions";
import { glassCard } from "../../glass";

/** One small card above the product form: how this product is sold. Saves on its own, separate from the form. */
export default function ProductStatusCard({ id, slug, initial }: { id: string; slug: string; initial: ProductMode }) {
  const [mode, setMode] = useState<ProductMode>(initial);
  const [saved, setSaved] = useState<ProductMode>(initial);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const note = PRODUCT_MODES.find((m) => m.id === mode)?.note;
  return (
    <section className={`${glassCard} mb-6 p-5`}>
      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Status</h2>
      <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">How this product is sold. This only changes the status, nothing else about the product.</p>
      <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Status">
        {PRODUCT_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={mode === m.id}
            onClick={() => { setMode(m.id); setMsg(null); }}
            className={`h-10 cursor-pointer rounded-full border px-4 text-sm font-semibold transition-colors ${mode === m.id ? "border-[#1B3445] bg-[#1B3445] text-white dark:border-[#8FC7EF] dark:bg-[#8FC7EF] dark:text-[#0B1620]" : "border-slate-300 text-slate-700 hover:border-slate-500 dark:border-white/20 dark:text-slate-200"}`}
          >
            {m.label}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{note}</p>
      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          disabled={pending || mode === saved}
          onClick={() => start(async () => { const r = await setProductModeAction(id, slug, mode); setMsg(r.message); if (r.ok) setSaved(mode); })}
          className="h-10 cursor-pointer rounded-full bg-[#1B3445] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#2A4A61] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#8FC7EF] dark:text-[#0B1620]"
        >
          {pending ? "Saving…" : "Save status"}
        </button>
        {msg && <span className="text-sm text-slate-600 dark:text-slate-300">{msg}</span>}
      </div>
    </section>
  );
}
