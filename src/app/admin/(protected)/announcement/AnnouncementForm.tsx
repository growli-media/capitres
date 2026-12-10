"use client";

import { useState, useTransition } from "react";
import AnnouncementBar from "@/components/layout/AnnouncementBar";
import { glassCard, glassInput, glassButtonPrimary, glassButtonSecondary } from "../../glass";
import type { Announcement, AnnouncementPages } from "@/lib/announcement/shared";
import { saveBar } from "./actions";

const lbl = "text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400";
const PAGES: [keyof AnnouncementPages, string][] = [
  ["home", "Home page"], ["shop", "Shop / product lists"], ["collections", "Collections"], ["products", "Product pages"], ["sets", "Set pages"], ["other", "Other pages (about, contact…)"],
];
const PRESETS = [
  { name: "Black", bg: "#000000", color: "#ffffff", accentColor: "#ff3b30" },
  { name: "White", bg: "#ffffff", color: "#000000", accentColor: "#e11d1d" },
  { name: "Red", bg: "#c8102e", color: "#ffffff", accentColor: "#ffffff" },
];

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={`relative h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors ${on ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-700"}`}>
      <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? "start-[1.5rem]" : "start-0.5"}`} />
    </button>
  );
}

export default function AnnouncementForm({ initial, products, sets }: { initial: Announcement; products: { slug: string; title: string }[]; sets: { id: string; name: string }[] }) {
  const [a, setA] = useState<Announcement>(initial);
  const [saved, setSaved] = useState<Announcement>(initial);
  const [lang, setLang] = useState<"en" | "ar" | "ku">("en");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const dirty = JSON.stringify(a) !== JSON.stringify(saved);
  const up = (patch: Partial<Announcement>) => { setA((p) => ({ ...p, ...patch })); setMsg(null); };
  const loc = (k: "text" | "accent", l: "en" | "ar" | "ku", v: string) => up({ [k]: { ...a[k], [l]: v } } as Partial<Announcement>);

  const href = a.linkType === "product" && a.linkValue ? `/products/${a.linkValue}` : a.linkType === "set" && a.linkValue ? `/sets/${a.linkValue}` : a.linkType === "url" ? a.linkValue : null;
  // The preview always shows the bar, with the countdown ticking, even when it is off or the page filter would hide it.
  const previewBar = { ...a, enabled: true };

  const save = () => {
    start(async () => {
      const r = await saveBar(a);
      if (r.ok) { setSaved(a); setMsg({ ok: true, text: "Saved. It is live on the site within about 30 seconds." }); }
      else setMsg({ ok: false, text: r.error ?? "Could not save." });
    });
  };

  return (
    <div className="space-y-5">
      <section className={`${glassCard} p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Preview</h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Exactly how it looks at the top of the site.</p>
          </div>
          <div className="flex overflow-hidden rounded-full border border-slate-300/70 dark:border-slate-600/70">
            {(["en", "ar", "ku"] as const).map((l) => (
              <button key={l} type="button" onClick={() => setLang(l)} className={`h-9 cursor-pointer px-4 text-xs font-semibold ${lang === l ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "text-slate-600 dark:text-slate-300"}`}>{l.toUpperCase()}</button>
            ))}
          </div>
        </div>
        <div className={`site-font mt-4 overflow-hidden rounded-lg border border-slate-300/60 ${lang === "en" ? "" : "text-right"}`} lang={lang} dir={lang === "en" ? "ltr" : "rtl"}>
          {previewBar.text[lang] || previewBar.accent[lang] ? <AnnouncementBar a={previewBar} href={href} preview={{ lang }} /> : <p className="bg-slate-100 px-4 py-3 text-center text-xs text-slate-500">Write something below to see it here.</p>}
        </div>
      </section>

      <section className={`${glassCard} p-5`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Bar is {a.enabled ? "ON" : "OFF"}</h2>
          <Switch on={a.enabled} onChange={(v) => up({ enabled: v })} label="Bar on" />
        </div>
        <div className="mt-4 grid gap-3 lg:grid-cols-3">
          {(["en", "ar", "ku"] as const).map((l) => (
            <div key={l} className="space-y-2">
              <label className="block">
                <span className={lbl}>Text ({l.toUpperCase()})</span>
                <input dir={l === "en" ? "ltr" : "rtl"} maxLength={140} value={a.text[l]} onChange={(e) => loc("text", l, e.target.value)} placeholder={l === "en" ? "Matchday set — ends soon" : "Same as English if empty"} className={`mt-1 h-10 w-full px-3 ${glassInput}`} />
              </label>
              <label className="block">
                <span className={lbl}>Colored words after it ({l.toUpperCase()})</span>
                <input dir={l === "en" ? "ltr" : "rtl"} maxLength={60} value={a.accent[l]} onChange={(e) => loc("accent", l, e.target.value)} placeholder={l === "en" ? "-20% OFF" : ""} className={`mt-1 h-10 w-full px-3 ${glassInput}`} />
              </label>
            </div>
          ))}
        </div>
      </section>

      <section className={`${glassCard} p-5`}>
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Colours</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button key={p.name} type="button" onClick={() => up({ bg: p.bg, color: p.color, accentColor: p.accentColor })} className={`h-9 cursor-pointer px-4 text-sm ${glassButtonSecondary}`}>{p.name}</button>
          ))}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {([["bg", "Bar background"], ["color", "Text"], ["accentColor", "Colored words (e.g. the % off)"]] as const).map(([k, t]) => (
            <label key={k} className="flex items-center gap-3">
              <input type="color" value={a[k]} onChange={(e) => up({ [k]: e.target.value } as Partial<Announcement>)} className="h-10 w-14 cursor-pointer rounded border border-slate-300/70 bg-transparent p-0.5" />
              <span className="text-sm text-slate-700 dark:text-slate-300">{t}<span className="block font-mono text-[11px] text-slate-500">{a[k]}</span></span>
            </label>
          ))}
        </div>
      </section>

      <section className={`${glassCard} p-5`}>
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Countdown (optional)</h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Counts down to this moment in Baghdad time, next to the text. When it reaches zero the bar disappears by itself.</p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <input type="datetime-local" value={a.countdownLocal} onChange={(e) => up({ countdownLocal: e.target.value })} className={`h-10 px-3 ${glassInput}`} />
          {a.countdownLocal && <button type="button" onClick={() => up({ countdownLocal: "" })} className={`h-9 px-4 text-sm ${glassButtonSecondary}`}>No countdown</button>}
        </div>
      </section>

      <section className={`${glassCard} p-5`}>
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Where it links</h2>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <select value={a.linkType} onChange={(e) => up({ linkType: e.target.value as Announcement["linkType"], linkValue: "" })} className={`h-10 px-3 ${glassInput}`}>
            <option value="none">No link</option><option value="product">A product</option><option value="set">A set</option><option value="url">A web address</option>
          </select>
          {a.linkType === "product" && (
            <select value={a.linkValue} onChange={(e) => up({ linkValue: e.target.value })} className={`h-10 min-w-56 px-3 ${glassInput}`}>
              <option value="">Choose a product…</option>{products.map((p) => <option key={p.slug} value={p.slug}>{p.title}</option>)}
            </select>
          )}
          {a.linkType === "set" && (
            <select value={a.linkValue} onChange={(e) => up({ linkValue: e.target.value })} className={`h-10 min-w-56 px-3 ${glassInput}`}>
              <option value="">Choose a set…</option>{sets.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          )}
          {a.linkType === "url" && <input value={a.linkValue} onChange={(e) => up({ linkValue: e.target.value })} placeholder="https://… or /shop" className={`h-10 min-w-64 px-3 ${glassInput}`} />}
        </div>
        {a.linkType === "set" && sets.length === 0 && <p className="mt-2 text-xs text-slate-500">No sets yet. Create one under Sets. Private-link sets need their own link, so link those with a web address.</p>}
      </section>

      <section className={`${glassCard} p-5`}>
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Show it on</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {PAGES.map(([k, t]) => (
            <label key={k} className="flex items-center justify-between gap-3 rounded-xl border border-slate-300/60 px-3 py-2.5 text-sm text-slate-700 dark:border-slate-700/60 dark:text-slate-300">
              {t}<Switch on={a.pages[k]} onChange={(v) => up({ pages: { ...a.pages, [k]: v } })} label={t} />
            </label>
          ))}
        </div>
      </section>

      <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-3">
        <button type="button" onClick={save} disabled={pending || !dirty} className={`h-11 px-6 ${glassButtonPrimary} disabled:opacity-60`}>{pending ? "Saving…" : "Save"}</button>
        {msg && <span className={`rounded-full bg-white/80 px-3 py-1.5 text-sm dark:bg-slate-900/80 ${msg.ok ? "text-emerald-600" : "text-red-600"}`} role="status">{msg.text}</span>}
      </div>
    </div>
  );
}
