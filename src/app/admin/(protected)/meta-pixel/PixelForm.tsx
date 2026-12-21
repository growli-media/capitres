"use client";

import { useState, useTransition } from "react";
import { glassCard, glassInput, glassButtonPrimary } from "../../glass";
import { savePixelSettings } from "./actions";

const lbl = "text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400";
const EVENTS: [string, string][] = [
  ["PageView", "Every page someone opens, including each page they move to"],
  ["ViewContent", "Someone looks at a product (name, price, category)"],
  ["ViewCategory", "Someone opens a collection, a shop category, a set, gift cards or the pre-order page"],
  ["AddToCart", "A piece is added (size, colour, quantity, value)"],
  ["ViewCart", "The cart is opened"],
  ["RemoveFromCart", "A piece is taken out of the cart"],
  ["PromoApplied / PromoRejected", "A promo code is tried, with the code"],
  ["InitiateCheckout", "Checkout is opened, with every piece in the cart"],
  ["AddShippingInfo", "Iraq or outside Iraq, the delivery option and the country"],
  ["AddPaymentInfo", "Card or cash on delivery picked"],
  ["Purchase", "An order is placed or paid, with products, delivery, discount, promo code and payment method. Also sent from our server so it is not lost"],
  ["Lead", "Newsletter or signup popup sign-up"],
  ["Contact", "Contact form sent"],
];

export default function PixelForm({ initial }: { initial: { enabled: boolean; pixelId: string; testCode?: string } }) {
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
        <label className="mt-5 block">
          <span className={lbl}>Test code (only while testing)</span>
          <input value={s.testCode ?? ""} onChange={(e) => { setS({ ...s, testCode: e.target.value }); setMsg(null); }} className={`${glassInput} mt-1.5 max-w-sm`} placeholder="TEST12345" />
          <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">From Events Manager → Test events. While it is filled in, the server purchase events show up in the Test events tab. Clear it when you are done.</span>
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
