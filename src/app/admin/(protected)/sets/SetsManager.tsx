"use client";

import { useMemo, useState, useTransition } from "react";
import { upload } from "@vercel/blob/client";
import { glassCard, glassInput, glassButtonPrimary, glassButtonSecondary } from "../../glass";
import { emptyLoc, savings, sumPrices, bundleOpen, type Bundle, type Prices } from "@/lib/bundles/shared";
import { formatCurrency } from "@/lib/money";
import { addExampleSet, removeSet, saveSet } from "./actions";

export interface AdminProduct { slug: string; title: string; image: string | null; prices: Prices }

const iqd = (n: number) => formatCurrency(n, "IQD", "en");
const usd = (n: number) => formatCurrency(n, "USD", "en");
const eur = (n: number) => formatCurrency(n, "EUR", "en");
const lbl = "text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400";
const code = () => Array.from({ length: 8 }, () => "abcdefghjkmnpqrstuvwxyz23456789"[Math.floor(Math.random() * 31)]).join("");
const toLocal = (iso: string | null) => (iso ? new Date(Date.parse(iso) + 3 * 3600_000).toISOString().slice(0, 16) : "");

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={`relative h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors ${on ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-700"}`}>
      <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? "start-[1.5rem]" : "start-0.5"}`} />
    </button>
  );
}

function blank(): Bundle {
  return { id: "", name: emptyLoc(), tagline: emptyLoc(), cover: null, coverText: true, coverCutout: false, coverTone: "dark", slugs: [], price: { IQD: 0, USD: 0, EUR: 0 }, active: true, access: "public", links: [], popup: { enabled: false, slugs: [], delaySec: 8 }, endsAt: null };
}

function Picker({ products, value, onChange, max }: { products: AdminProduct[]; value: string[]; onChange: (v: string[]) => void; max?: number }) {
  const [q, setQ] = useState("");
  const shown = products.filter((p) => !q || p.title.toLowerCase().includes(q.toLowerCase()));
  const toggle = (s: string) => onChange(value.includes(s) ? value.filter((x) => x !== s) : max && value.length >= max ? value : [...value, s]);
  return (
    <div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" className={`mb-2 h-10 w-full px-3 ${glassInput}`} />
      <ul className="grid max-h-72 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
        {shown.map((p) => {
          const on = value.includes(p.slug);
          return (
            <li key={p.slug}>
              <button type="button" onClick={() => toggle(p.slug)} className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border p-2 text-start transition-colors ${on ? "border-slate-900 bg-slate-900/5 dark:border-white dark:bg-white/10" : "border-slate-300/60 hover:bg-white/50 dark:border-slate-700/60 dark:hover:bg-white/5"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.image ? <img src={p.image} alt="" className="h-12 w-10 shrink-0 rounded object-cover" /> : <span className="h-12 w-10 shrink-0 rounded bg-slate-200 dark:bg-slate-700" />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-slate-900 dark:text-slate-100">{p.title}</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">{iqd(p.prices.IQD)}</span>
                </span>
                <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[11px] ${on ? "border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900" : "border-slate-400"}`}>{on ? "✓" : ""}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function SetsManager({ initial, products, rates }: { initial: Bundle[]; products: AdminProduct[]; rates: { usd: number; eur: number } }) {
  const [list, setList] = useState<Bundle[]>(initial);
  const [b, setB] = useState<Bundle | null>(null);
  const [endsLocal, setEndsLocal] = useState("");
  const [px, setPx] = useState({ IQD: "", USD: "", EUR: "" });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [uploading, setUploading] = useState(false);
  const [now] = useState(() => Date.now());
  const bySlug = useMemo(() => new Map(products.map((p) => [p.slug, p])), [products]);
  const origin = typeof window === "undefined" ? "" : window.location.origin;

  const open = (x: Bundle) => {
    setB(x);
    setEndsLocal(toLocal(x.endsAt));
    setPx({ IQD: x.price.IQD ? String(x.price.IQD) : "", USD: x.price.USD ? (x.price.USD / 100).toFixed(2) : "", EUR: x.price.EUR ? (x.price.EUR / 100).toFixed(2) : "" });
    setMsg(null);
  };
  const up = (patch: Partial<Bundle>) => { setB((p) => (p ? { ...p, ...patch } : p)); setMsg(null); };

  const chosen = (b?.slugs ?? []).map((s) => bySlug.get(s)).filter((p): p is AdminProduct => !!p);
  const normal = sumPrices(chosen.map((p) => p.prices));
  const priceNow: Prices = { IQD: Math.round(Number(px.IQD) || 0), USD: Math.round((Number(px.USD) || 0) * 100), EUR: Math.round((Number(px.EUR) || 0) * 100) };
  const sv = savings(normal, priceNow);

  async function uploadCover(file: File) {
    setUploading(true);
    setMsg(null);
    try {
      const r = await upload(file.name, file, { access: "public", handleUploadUrl: "/admin/blob-upload" });
      up({ cover: r.url });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Upload failed." });
    } finally {
      setUploading(false);
    }
  }

  const fill = () => {
    const i = Number(px.IQD) || 0;
    setPx((p) => ({ ...p, USD: (i / rates.usd).toFixed(2), EUR: (i / rates.eur).toFixed(2) }));
  };

  const save = () => {
    if (!b) return;
    const next: Bundle = { ...b, price: priceNow, endsAt: endsLocal ? new Date(`${endsLocal}:00+03:00`).toISOString() : null };
    start(async () => {
      const r = await saveSet(next);
      if (!r.ok || !r.bundle) { setMsg({ ok: false, text: r.error ?? "Could not save." }); return; }
      const saved = r.bundle;
      setList((l) => [...l.filter((x) => x.id !== saved.id), saved].sort((a, c) => a.name.en.localeCompare(c.name.en)));
      setB(saved);
      setMsg({ ok: true, text: "Saved." });
    });
  };

  const del = (x: Bundle) => {
    if (!window.confirm(`Remove the set "${x.name.en}"? Orders already placed stay as they are.`)) return;
    start(async () => {
      const r = await removeSet(x.id);
      if (r.ok) { setList((l) => l.filter((y) => y.id !== x.id)); setB(null); }
      else setMsg({ ok: false, text: r.error ?? "Could not remove." });
    });
  };

  const copy = (t: string) => { void navigator.clipboard?.writeText(t); setMsg({ ok: true, text: "Link copied." }); };

  if (!b) {
    return (
      <div>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => open(blank())} className={`h-11 px-5 ${glassButtonPrimary}`}>New set</button>
          {!list.some((x) => x.id === "coachset") && (
            <button type="button" disabled={pending} onClick={() => start(async () => { const r = await addExampleSet(); if (r.ok && r.bundle) { const ex = r.bundle; setList((l) => [...l, ex]); open(ex); } else setMsg({ ok: false, text: r.error ?? "Could not add." }); })} className={`h-11 px-5 ${glassButtonSecondary}`}>Add the Coach set example (switched off)</button>
          )}
        </div>
        <ul className="mt-5 grid gap-4 md:grid-cols-2">
          {list.length === 0 && <li className={`${glassCard} p-6 text-sm text-slate-600 dark:text-slate-400`}>No sets yet.</li>}
          {list.map((x) => {
            const items = x.slugs.map((s) => bySlug.get(s)).filter((p): p is AdminProduct => !!p);
            const n = sumPrices(items.map((p) => p.prices));
            const s = savings(n, x.price);
            const live = bundleOpen(x, now);
            return (
              <li key={x.id} className={`${glassCard} p-5`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold text-slate-900 dark:text-slate-100">{x.name.en}</p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{items.map((p) => p.title).join(" + ")}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${live ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-slate-500/15 text-slate-600 dark:text-slate-300"}`}>{live ? "Live" : x.endsAt && Date.parse(x.endsAt) <= now ? "Ended" : "Off"}</span>
                </div>
                <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">
                  <s className="opacity-60">{iqd(n.IQD)}</s> <b>{iqd(x.price.IQD)}</b>{s.percent > 0 && <span className="ms-2 text-emerald-600 dark:text-emerald-400">−{s.percent}%</span>}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                  <span className="rounded-full border border-slate-300/60 px-2 py-0.5 dark:border-slate-700">{x.access === "link" ? `Private links (${x.links.filter((l) => l.active).length})` : "Public"}</span>
                  {x.popup.enabled && <span className="rounded-full border border-slate-300/60 px-2 py-0.5 dark:border-slate-700">Popup on {x.popup.slugs.length} product{x.popup.slugs.length === 1 ? "" : "s"}</span>}
                </div>
                <div className="mt-4 flex gap-2">
                  <button type="button" onClick={() => open(x)} className={`h-9 px-4 text-sm ${glassButtonSecondary}`}>Edit</button>
                  {x.access === "public" && <button type="button" onClick={() => copy(`${origin}/en/sets/${x.id}`)} className={`h-9 px-4 text-sm ${glassButtonSecondary}`}>Copy link</button>}
                </div>
              </li>
            );
          })}
        </ul>
        {msg && <p className={`mt-3 text-sm ${msg.ok ? "text-emerald-600" : "text-red-600"}`} role="status">{msg.text}</p>}
      </div>
    );
  }

  const setUrl = (k?: string) => `${origin}/en/sets/${b.id}${k ? `?k=${k}` : ""}`;

  return (
    <div className="space-y-5">
      <button type="button" onClick={() => setB(null)} className="cursor-pointer text-sm text-slate-600 underline dark:text-slate-400">← All sets</button>

      <section className={`${glassCard} p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{b.id ? "Edit set" : "New set"}</h2>
          <label className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300">On <Switch on={b.active} onChange={(v) => up({ active: v })} label="Set on" /></label>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {(["en", "ar", "ku"] as const).map((l) => (
            <label key={l} className="block">
              <span className={lbl}>Name ({l.toUpperCase()})</span>
              <input dir={l === "en" ? "ltr" : "rtl"} value={b.name[l]} onChange={(e) => up({ name: { ...b.name, [l]: e.target.value } })} placeholder={l === "en" ? "Matchday set" : "Same as English if empty"} className={`mt-1 h-10 w-full px-3 ${glassInput}`} />
            </label>
          ))}
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {(["en", "ar", "ku"] as const).map((l) => (
            <label key={l} className="block">
              <span className={lbl}>Tagline ({l.toUpperCase()}) · optional</span>
              <input dir={l === "en" ? "ltr" : "rtl"} value={b.tagline[l]} onChange={(e) => up({ tagline: { ...b.tagline, [l]: e.target.value } })} placeholder={l === "en" ? "Own the full story" : ""} className={`mt-1 h-10 w-full px-3 ${glassInput}`} />
            </label>
          ))}
        </div>
      </section>

      <section className={`${glassCard} p-5`}>
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Cover picture (optional)</h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Shown for the set on the shop page, the set page and the popup, instead of the product photos. Best size: portrait 4:5, 1080 × 1350 px (up to 2160 × 2700 for extra sharp screens), JPG or WebP, under 1 MB.</p>
        <div className="mt-3 flex flex-wrap items-center gap-4">
          {b.cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={b.cover} alt="" className="h-40 w-32 rounded-lg border border-slate-300/60 object-cover" />
          ) : (
            <div className="flex h-40 w-32 items-center justify-center rounded-lg border border-dashed border-slate-400/60 text-xs text-slate-500">No cover</div>
          )}
          <div className="flex flex-col gap-2">
            <label className={`inline-flex h-10 cursor-pointer items-center px-4 text-sm ${glassButtonSecondary}`}>
              {uploading ? "Uploading…" : b.cover ? "Replace picture" : "Upload picture"}
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={uploading} onChange={(e) => { const f = e.target.files?.[0]; if (f) void uploadCover(f); e.target.value = ""; }} />
            </label>
            {b.cover && <button type="button" onClick={() => up({ cover: null })} className="cursor-pointer text-left text-xs text-red-600">Remove picture</button>}
          </div>
        </div>
        {b.cover && (
          <div className="mt-4 space-y-3 border-t border-slate-300/50 pt-4 dark:border-slate-700/50">
            <label className="flex items-center justify-between gap-3 text-sm text-slate-700 dark:text-slate-300">
              <span>Write the title, “% off” and the price on the picture<span className="block text-xs text-slate-500 dark:text-slate-400">Use a picture with no text. The site writes it in the visitor&apos;s language (English, Arabic, Kurdish) and currency. Turn off if your picture already has its own text.</span></span>
              <Switch on={b.coverText} onChange={(v) => up({ coverText: v })} label="Text on picture" />
            </label>
            <label className="flex items-center justify-between gap-3 text-sm text-slate-700 dark:text-slate-300">
              <span>The picture is a cut-out (PNG, transparent background)<span className="block text-xs text-slate-500 dark:text-slate-400">The people are shown in the middle, smaller, on a clean panel with the text above and the details below.</span></span>
              <Switch on={b.coverCutout} onChange={(v) => up({ coverCutout: v })} label="Cut-out picture" />
            </label>
            {b.coverText && (
              <div className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300">
                Text colour
                {(["dark", "light"] as const).map((t) => (
                  <button key={t} type="button" onClick={() => up({ coverTone: t })} className={`h-9 cursor-pointer rounded-full border px-4 text-xs font-semibold ${b.coverTone === t ? "border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900" : "border-slate-300/70 dark:border-slate-600"}`}>{t === "dark" ? "Dark (light picture)" : "Light (dark picture)"}</button>
                ))}
              </div>
            )}
            <p className="text-xs text-slate-500 dark:text-slate-400">The whole picture always shows, so all the products stay visible on every screen. Where the screen is a different shape, the picture&apos;s edges blend outward.</p>
          </div>
        )}
      </section>

      <section className={`${glassCard} p-5`}>
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">1. Products in the set</h2>
        <p className="mb-3 mt-0.5 text-xs text-slate-500 dark:text-slate-400">Pick two or more (up to 8). The customer chooses the size of each one.</p>
        <Picker products={products} value={b.slugs} onChange={(v) => up({ slugs: v })} max={8} />
      </section>

      <section className={`${glassCard} p-5`}>
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">2. Price</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {([["IQD", iqd(normal.IQD)], ["USD", usd(normal.USD)], ["EUR", eur(normal.EUR)]] as const).map(([c, v]) => (
            <div key={c} className="rounded-xl border border-slate-300/60 p-3 dark:border-slate-700/60">
              <p className={lbl}>{c} · separately</p>
              <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">{chosen.length ? v : "—"}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {([["IQD", "IQD", "1000"], ["USD", "USD ($)", "0.01"], ["EUR", "EUR (€)", "0.01"]] as const).map(([c, name, step]) => (
            <label key={c} className="block">
              <span className={lbl}>Set price · {name}</span>
              <input type="number" inputMode="decimal" min="0" step={step} value={px[c]} onChange={(e) => { setPx((p) => ({ ...p, [c]: e.target.value })); setMsg(null); }} className={`mt-1 h-11 w-full px-3 text-base font-semibold ${glassInput}`} />
            </label>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" onClick={fill} className={`h-9 px-4 text-sm ${glassButtonSecondary}`}>Fill USD and EUR from IQD</button>
          <span className="text-xs text-slate-500 dark:text-slate-400">Uses today&apos;s exchange rates (1 USD = {rates.usd} IQD, 1 EUR = {rates.eur} IQD). You can still change them.</span>
        </div>
        {chosen.length > 1 && priceNow.IQD > 0 && (
          <div className="mt-4 rounded-xl bg-emerald-500/10 p-4 text-sm text-slate-800 dark:text-slate-200">
            {sv.percent > 0 ? (
              <>The customer saves <b>{sv.percent}%</b>: {iqd(sv.amount.IQD)} · {usd(sv.amount.USD)} · {eur(sv.amount.EUR)}</>
            ) : (
              <span className="text-red-600">The set price is not lower than the normal total, so there is nothing to save.</span>
            )}
          </div>
        )}
      </section>

      <section className={`${glassCard} p-5`}>
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">3. Who gets it</h2>
        <div role="radiogroup" className="mt-3 flex flex-wrap gap-2">
          {([["public", "Everyone (public set page)"], ["link", "Only people with a private link"]] as const).map(([v, t]) => (
            <button key={v} type="button" role="radio" aria-checked={b.access === v} onClick={() => up({ access: v })} className={`h-10 cursor-pointer rounded-full border px-4 text-sm font-medium ${b.access === v ? "border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900" : "border-slate-300/70 text-slate-700 dark:border-slate-600 dark:text-slate-300"}`}>{t}</button>
          ))}
        </div>
        {b.access === "public" ? (
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
            Anyone with the set page can buy it. {b.id ? <button type="button" onClick={() => copy(setUrl())} className="cursor-pointer font-medium underline">Copy the set page link</button> : "Save the set to get its link."}
          </p>
        ) : (
          <div className="mt-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">Every link opens the same set. Make one link per customer for a personal offer, or one link to share on Instagram for everyone who enters through it. Turn a link off any time.</p>
            <ul className="mt-3 space-y-2">
              {b.links.map((l, i) => (
                <li key={l.code} className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-300/60 p-2 dark:border-slate-700/60">
                  <input value={l.label} onChange={(e) => up({ links: b.links.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} placeholder="Who or where (e.g. Instagram bio)" className={`h-9 min-w-0 flex-1 basis-40 px-3 ${glassInput}`} />
                  <span className="font-mono text-xs text-slate-500">{l.code}</span>
                  {b.id ? <button type="button" onClick={() => copy(setUrl(l.code))} className={`h-9 px-3 text-xs ${glassButtonSecondary}`}>Copy link</button> : <span className="text-xs text-slate-400">save first</span>}
                  <Switch on={l.active} onChange={(v) => up({ links: b.links.map((x, j) => (j === i ? { ...x, active: v } : x)) })} label="Link on" />
                  <button type="button" onClick={() => up({ links: b.links.filter((_, j) => j !== i) })} className="cursor-pointer px-2 text-xs text-red-600">Delete</button>
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => up({ links: [...b.links, { code: code(), label: "", active: true }] })} className={`mt-3 h-9 px-4 text-sm ${glassButtonSecondary}`}>Add a private link</button>
          </div>
        )}
        <label className="mt-5 block max-w-xs">
          <span className={lbl}>Ends (Baghdad time) · optional</span>
          <input type="datetime-local" value={endsLocal} onChange={(e) => { setEndsLocal(e.target.value); setMsg(null); }} className={`mt-1 h-10 w-full px-3 ${glassInput}`} />
          <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">After this the set closes by itself.</span>
        </label>
      </section>

      <section className={`${glassCard} p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">4. Popup (optional)</h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Shows the set in a small popup while someone shops the products you pick. Once per visit. For private-link sets it only shows to people who came in through a link.</p>
          </div>
          <Switch on={b.popup.enabled} onChange={(v) => up({ popup: { ...b.popup, enabled: v } })} label="Popup on" />
        </div>
        {b.popup.enabled && (
          <div className="mt-4 space-y-4">
            <label className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300">
              Show after
              <input type="number" min={0} max={600} value={b.popup.delaySec} onChange={(e) => up({ popup: { ...b.popup, delaySec: Math.max(0, Math.min(600, Number(e.target.value) || 0)) } })} className={`h-10 w-20 px-3 text-center ${glassInput}`} />
              seconds
            </label>
            <div>
              <p className={`${lbl} mb-2`}>Show it on these products ({b.popup.slugs.length})</p>
              <Picker products={products} value={b.popup.slugs} onChange={(v) => up({ popup: { ...b.popup, slugs: v } })} />
              <button type="button" onClick={() => up({ popup: { ...b.popup, slugs: b.slugs } })} className="mt-2 cursor-pointer text-xs underline text-slate-600 dark:text-slate-400">Use the products in the set</button>
            </div>
          </div>
        )}
      </section>

      <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-3">
        <button type="button" onClick={save} disabled={pending} className={`h-11 px-6 ${glassButtonPrimary} disabled:opacity-60`}>{pending ? "Saving…" : "Save set"}</button>
        {b.id && <button type="button" onClick={() => del(b)} disabled={pending} className="h-11 cursor-pointer px-4 text-sm text-red-600">Remove set</button>}
        {msg && <span className={`rounded-full bg-white/80 px-3 py-1.5 text-sm dark:bg-slate-900/80 ${msg.ok ? "text-emerald-600" : "text-red-600"}`} role="status">{msg.text}</span>}
      </div>
    </div>
  );
}
