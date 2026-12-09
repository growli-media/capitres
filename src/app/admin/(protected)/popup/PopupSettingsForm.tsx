"use client";

import { useState, useTransition } from "react";
import SignupPopup, { POPUP_DESIGNS, type FieldMode, type PopupLang } from "@/components/popup/SignupPopup";
import { cleanFieldModes, type PopupSettings } from "@/lib/popup/types";
import { glassCard, glassInput, glassButtonPrimary, glassButtonSecondary } from "../../glass";
import { savePopup } from "./actions";

function Row({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0 flex-1 basis-56">
        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{title}</p>
        {note && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{note}</p>}
      </div>
      {children}
    </div>
  );
}

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={`relative h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors ${on ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-700"}`}>
      <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? "start-[1.5rem]" : "start-0.5"}`} />
    </button>
  );
}

function Seg({ value, onChange, label }: { value: FieldMode; onChange: (v: FieldMode) => void; label: string }) {
  const opts: { id: FieldMode; text: string }[] = [{ id: "off", text: "Off" }, { id: "optional", text: "Optional" }, { id: "required", text: "Required" }];
  return (
    <div role="radiogroup" aria-label={label} className="flex overflow-hidden rounded-full border border-slate-300/70 dark:border-slate-600/70">
      {opts.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)} className={`h-9 cursor-pointer px-3.5 text-xs font-semibold transition-colors ${value === o.id ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "text-slate-600 hover:bg-white/50 dark:text-slate-300 dark:hover:bg-white/10"}`}>{o.text}</button>
      ))}
    </div>
  );
}

export default function PopupSettingsForm({ initial, sample }: { initial: PopupSettings; sample: { name: string; image: string | null } | null }) {
  const [s, setS] = useState<PopupSettings>(initial);
  const [saved, setSaved] = useState<PopupSettings>(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [lang, setLang] = useState<PopupLang>("en");
  const [previewKey, setPreviewKey] = useState(0);
  const dirty = JSON.stringify(s) !== JSON.stringify(saved);
  const up = <K extends keyof PopupSettings>(k: K, v: PopupSettings[K]) => { setS((p) => ({ ...p, [k]: v })); setMsg(null); };
  const num = "h-10 w-24 px-3 text-center " + glassInput;
  /** Picks a mode for one field. Two fields can never both be off, and a lone field has to be required: the popup adjusts the other one. */
  const setField = (k: "emailMode" | "phoneMode", v: FieldMode) => {
    const wanted = { ...s, [k]: v };
    const fixed = cleanFieldModes(wanted);
    setS({ ...wanted, ...fixed });
    setMsg(null);
  };

  const save = (next: PopupSettings) => {
    start(async () => {
      const r = await savePopup(next);
      if (r.ok) { setSaved(next); setMsg({ ok: true, text: next.enabled ? "Saved. The popup is live." : "Saved. The popup is off." }); }
      else setMsg({ ok: false, text: r.error ?? "Could not save." });
    });
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,26rem)_1fr]">
      <div className="space-y-4">
        <div className={`${glassCard} p-5`}>
          <Row title={s.enabled ? "Popup is ON" : "Popup is OFF"} note={s.enabled ? "Visitors on product pages will see it." : "Nobody sees it until you switch it on."}>
            <Switch on={s.enabled} onChange={(v) => { const n = { ...s, enabled: v }; setS(n); save(n); }} label="Popup on or off" />
          </Row>
          <p className="text-xs text-slate-500 dark:text-slate-400">The switch saves right away. Everything else saves with the button below.</p>
        </div>

        <div className={`${glassCard} divide-y divide-slate-200/60 p-5 dark:divide-slate-700/50`}>
          <Row title="Discount" note="Percent off the first order.">
            <div className="flex items-center gap-2"><input type="number" min={1} max={50} value={s.percent} onChange={(e) => up("percent", Number(e.target.value))} className={num} /><span className="text-sm text-slate-500">%</span></div>
          </Row>
          <Row title="Show after" note="Seconds after the page opens.">
            <div className="flex items-center gap-2"><input type="number" min={0} max={120} value={s.delaySeconds} onChange={(e) => up("delaySeconds", Number(e.target.value))} className={num} /><span className="text-sm text-slate-500">sec</span></div>
          </Row>
          <Row title="Code valid for" note="After this the code stops working.">
            <div className="flex items-center gap-2"><input type="number" min={1} max={365} value={s.validDays} onChange={(e) => up("validDays", Number(e.target.value))} className={num} /><span className="text-sm text-slate-500">days</span></div>
          </Row>
          <Row title="Email" note="Off, optional or required.">
            <Seg value={s.emailMode} onChange={(v) => setField("emailMode", v)} label="Email field" />
          </Row>
          <Row title="WhatsApp number" note="Off, optional or required.">
            <Seg value={s.phoneMode} onChange={(v) => setField("phoneMode", v)} label="WhatsApp field" />
          </Row>
          <p className="py-3 text-xs text-slate-500 dark:text-slate-400">
            {s.emailMode === "optional" && s.phoneMode === "optional" ? "Both optional: the visitor must fill in at least one." : "At least one field is always asked. If only one field is on, it is required."}
          </p>
          <Row title="Also on shop pages" note="Off: product pages only. The home page never shows it.">
            <Switch on={s.shopPages} onChange={(v) => up("shopPages", v)} label="Also on shop pages" />
          </Row>
        </div>

        <div className={`${glassCard} p-5`}>
          <p className="mb-3 text-sm font-medium text-slate-900 dark:text-slate-100">Look</p>
          <div className="grid gap-2">
            {POPUP_DESIGNS.map((d) => (
              <button key={d.id} type="button" onClick={() => { up("design", d.id); setPreviewKey((k) => k + 1); }} className={`cursor-pointer rounded-xl border p-3 text-start transition-colors ${s.design === d.id ? "border-slate-900 bg-slate-900/5 dark:border-slate-200 dark:bg-white/10" : "border-slate-300/60 hover:bg-white/40 dark:border-slate-700/60 dark:hover:bg-white/5"}`}>
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{d.name}</span>
                <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">{d.note}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" disabled={!dirty || pending} onClick={() => save(s)} className={`${glassButtonPrimary} h-11 px-6 text-sm font-semibold`}>{pending ? "Saving..." : "Save changes"}</button>
          {dirty && <button type="button" onClick={() => { setS(saved); setMsg(null); }} className={`${glassButtonSecondary} h-11 px-5 text-sm font-medium`}>Undo</button>}
          {msg && <span role="status" className={`text-sm font-medium ${msg.ok ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>{msg.text}</span>}
        </div>
      </div>

      <div className={`${glassCard} p-4 xl:sticky xl:top-20 xl:self-start`}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Preview <span className="font-normal text-slate-500">(demo, nothing is sent)</span></p>
          <div className="flex gap-1.5">
            {(["en", "ar", "ku"] as const).map((l) => (
              <button key={l} type="button" onClick={() => setLang(l)} className={`h-8 cursor-pointer rounded-full px-3 text-xs font-semibold uppercase ${lang === l ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "bg-slate-200/70 text-slate-700 dark:bg-slate-700/60 dark:text-slate-200"}`}>{l}</button>
            ))}
            <button type="button" onClick={() => setPreviewKey((k) => k + 1)} className="h-8 cursor-pointer rounded-full bg-slate-200/70 px-3 text-xs font-semibold text-slate-700 dark:bg-slate-700/60 dark:text-slate-200">Replay</button>
          </div>
        </div>
        <div className="relative h-[46rem] overflow-hidden rounded-xl bg-[#e9e7e0] dark:bg-slate-900">
          <SignupPopup key={`${previewKey}-${s.design}-${lang}-${s.emailMode}-${s.phoneMode}-${s.percent}`} design={s.design} lang={lang} mode={{ email: s.emailMode, phone: s.phoneMode }} percent={s.percent} image={sample?.image ?? null} productName={sample?.name ?? null} onClose={() => setPreviewKey((k) => k + 1)} />
        </div>
      </div>
    </div>
  );
}
