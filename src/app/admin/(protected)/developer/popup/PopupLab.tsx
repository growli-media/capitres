"use client";

import { useEffect, useState } from "react";
import { ArrowClockwise } from "@phosphor-icons/react";
import SignupPopup, { POPUP_DESIGNS, type PopupDesign, type PopupLang, type PopupMode } from "@/components/popup/SignupPopup";
import PhoneFrame from "../../components/PhoneFrame";
import { BrowserFrame, DeviceToggle, type Device } from "../../components/DeviceFrame";
import { glassCard } from "../../../glass";

type Where = "product" | "shop" | "collections" | "journal" | "home";
const WHERE: { id: Where; label: string; path: string }[] = [
  { id: "product", label: "A product page", path: "/products/" },
  { id: "shop", label: "Shop all", path: "/shop" },
  { id: "collections", label: "Collections", path: "/collections" },
  { id: "journal", label: "Journal", path: "/blog" },
  { id: "home", label: "Home (not recommended)", path: "" },
];

const chip = (on: boolean) => `h-8 cursor-pointer rounded-full px-3.5 text-xs font-medium transition-colors ${on ? "bg-[#1B3445] text-white dark:bg-[#8FC7EF] dark:text-[#0B1620]" : "bg-white/40 text-slate-600 dark:bg-white/10 dark:text-slate-300"}`;

/** One run of the simulation. It is remounted (via `key`) for every change or Replay, so the clock starts from zero. */
function Stage({ device, design, lang, mode, delay, src, image }: { device: Device; design: PopupDesign; lang: PopupLang; mode: PopupMode; delay: number; src: string; image: string | null }) {
  const [ms, setMs] = useState(0);
  const [closed, setClosed] = useState(false);
  useEffect(() => {
    const id = setInterval(() => setMs((v) => (v >= delay * 1000 ? v : v + 100)), 100);
    return () => clearInterval(id);
  }, [delay]);
  const open = ms >= delay * 1000 && !closed;
  const left = Math.max(0, Math.ceil((delay * 1000 - ms) / 1000));

  const page = (h: number) => (
    <div className="relative bg-white" style={{ height: h }}>
      <iframe src={src} title="Website" className="absolute inset-0 h-full w-full border-0" />
      {open && <SignupPopup design={design} lang={lang} mode={mode} image={image} onClose={() => setClosed(true)} />}
    </div>
  );

  return (
    <div>
      <p className="mb-3 text-center text-xs text-slate-500 dark:text-slate-400" aria-live="polite">
        {closed ? "Popup closed. Press Replay to watch it again." : open ? "Popup is showing." : `Website opened. Popup arrives in ${left}s…`}
      </p>
      {device === "mobile" ? (
        <PhoneFrame barBg="#ffffff" tone="dark">{page(750)}</PhoneFrame>
      ) : (
        <BrowserFrame url={`capitres.com${src.replace(/^\/(en|ar|ku)/, "")}`} height={640}>{page(640)}</BrowserFrame>
      )}
    </div>
  );
}

export default function PopupLab({ image, productSlug }: { image: string | null; productSlug: string | null }) {
  const [design, setDesign] = useState<PopupDesign>("classic");
  const [device, setDevice] = useState<Device>("mobile");
  const [lang, setLang] = useState<PopupLang>("en");
  const [mode, setMode] = useState<PopupMode>("email");
  const [delay, setDelay] = useState(3);
  const [where, setWhere] = useState<Where>("product");
  const [run, setRun] = useState(0);

  const w = WHERE.find((x) => x.id === where)!;
  const src = `/${lang}${w.id === "product" ? (productSlug ? `/products/${productSlug}` : "/shop") : w.path}`;
  const row = "flex flex-wrap items-center gap-1.5";
  const label = "me-1 text-xs font-medium text-slate-500 dark:text-slate-400";

  return (
    <div className="space-y-6">
      <section className={`${glassCard} p-5`}>
        <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">Look</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {POPUP_DESIGNS.map((o) => {
            const on = o.id === design;
            return (
              <button key={o.id} type="button" aria-pressed={on} onClick={() => { setDesign(o.id); setRun((r) => r + 1); }} className={`cursor-pointer rounded-2xl border p-4 text-start transition-all ${on ? "border-[#1B3445] bg-[#1B3445]/10 ring-2 ring-[#1B3445] dark:border-[#8FC7EF] dark:bg-[#8FC7EF]/10 dark:ring-[#8FC7EF]" : "border-white/40 hover:border-[#5A7387] dark:border-white/10"}`}>
                <span className="flex items-center gap-2"><span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{o.name}</span>{o.id === "classic" && <span className="rounded-full bg-[#1B3445] px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase dark:bg-[#8FC7EF] dark:text-[#0B1620]">Chosen</span>}</span>
                <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{o.note}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className={`${glassCard} space-y-3 p-5`}>
        <div className={row}><span className={label}>Language</span>{(["en", "ar", "ku"] as const).map((l) => <button key={l} type="button" aria-pressed={lang === l} onClick={() => { setLang(l); setRun((r) => r + 1); }} className={chip(lang === l)}>{l === "en" ? "EN" : l === "ar" ? "عربي" : "کوردی"}</button>)}</div>
        <div className={row}><span className={label}>Asks for</span>
          <button type="button" aria-pressed={mode === "email"} onClick={() => { setMode("email"); setRun((r) => r + 1); }} className={chip(mode === "email")}>Email only</button>
          <button type="button" aria-pressed={mode === "email-phone"} onClick={() => { setMode("email-phone"); setRun((r) => r + 1); }} className={chip(mode === "email-phone")}>Email + WhatsApp</button>
        </div>
        <div className={row}><span className={label}>Page behind it</span>
          {WHERE.map((x) => <button key={x.id} type="button" aria-pressed={where === x.id} onClick={() => { setWhere(x.id); setRun((r) => r + 1); }} className={chip(where === x.id)}>{x.label}</button>)}
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">The popup is meant for the inside pages (products, shop, collections, journal). The home page is left alone so the first screen, with the slides, stays clean.</p>
        <div className={row}><label className={label} htmlFor="delay">Appears after</label><input id="delay" type="range" min={1} max={10} value={delay} onChange={(e) => { setDelay(Number(e.target.value)); setRun((r) => r + 1); }} className="w-40 accent-[#1B3445] dark:accent-[#8FC7EF]" /><span className="w-10 text-xs font-semibold text-slate-700 tabular-nums dark:text-slate-200">{delay} s</span></div>
      </section>

      <div>
        <div className="mb-3 flex flex-wrap items-center justify-center gap-3">
          <DeviceToggle value={device} onChange={(d) => { setDevice(d); setRun((r) => r + 1); }} />
          <button type="button" onClick={() => setRun((r) => r + 1)} className="mb-3 flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-white/40 px-3.5 text-xs font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300"><ArrowClockwise size={13} /> Replay</button>
        </div>
        <Stage key={`${run}`} device={device} design={design} lang={lang} mode={mode} delay={delay} src={src} image={image} />
      </div>
    </div>
  );
}
