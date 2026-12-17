"use client";

import { useState, useTransition } from "react";
import { glassCard, glassInput, glassButtonPrimary } from "../../glass";
import { savePixelSettings } from "./actions";

const lbl = "text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400";
const EVENTS: [string, string][] = [
  ["PageView", "Every page someone opens"],
  ["ViewContent", "Someone looks at a product"],
  ["AddToCart", "Someone adds a piece to the cart"],
  ["InitiateCheckout", "Someone starts checkout"],
  ["Purchase", "An order is paid (also sent from our server, so it is not lost)"],
];

export default function PixelForm({ initial }: { initial: { enabled: boolean; pixelId: string } }) {
  const [s, setS] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const dirty = JSON.stringify(s) !== JSON.stringify(saved);

  const save = () =>
    start(async () => {
      const r = await savePixelSettings(s);
      if (r.ok) { setSaved(s); setMsg({ ok: true, text: "Saved. It is live on the site within about 30 seconds." }); }
      else setMsg({ ok: false, text: r.error ?? "Could not save." });
    });

  return (
    <div className="space-y-5">
      <section className={`${glassCard} p-5`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Pixel is {s.enabled ? "ON" : "OFF"}</h2>
          <button type="button" role="switch" aria-checked={s.enabled} aria-label="Meta Pixel on or off" onClick={() => { setS({ ...s, enabled: !s.enabled }); setMsg(null); }} className={`relative h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors ${s.enabled ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-700"}`}>
            <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${s.enabled ? "start-[1.5rem]" : "start-0.5"}`} />
          </button>
        </div>
        <label className="mt-5 block">
          <span className={lbl}>Pixel ID</span>
          <input value={s.pixelId} onChange={(e) => { setS({ ...s, pixelId: e.target.value }); setMsg(null); }} inputMode="numeric" className={`${glassInput} mt-1.5 max-w-sm`} placeholder="2727315034297752" />
          <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">Find it in Meta Events Manager → Data sources → your Pixel.</span>
        </label>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button type="button" onClick={save} disabled={pending || !dirty} className={`${glassButtonPrimary} disabled:opacity-50`}>{pending ? "Saving…" : "Save"}</button>
          {msg && <p className={`text-sm ${msg.ok ? "text-emerald-600" : "text-red-600"}`}>{msg.text}</p>}
        </div>
      </section>

      <section className={`${glassCard} p-5`}>
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">What the shop sends to Meta</h2>
        <ul className="mt-3 space-y-2 text-sm text-slate-700 dark:text-slate-300">
          {EVENTS.map(([n, d]) => (
            <li key={n}><span className="font-semibold">{n}</span> <span className="text-slate-500 dark:text-slate-400">— {d}</span></li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">To check it works, open Meta Events Manager → Test events, enter capitres.com, and click around the shop.</p>
      </section>
    </div>
  );
}
