"use client";

import PhoneFrame from "../components/PhoneFrame";
import { BrowserFrame, DeviceToggle, type Device } from "../components/DeviceFrame";
import { useRef, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, ArrowSquareOut, Plus, Trash, UploadSimple } from "@phosphor-icons/react";
import { glassButtonSecondary, glassCard, glassInput } from "../../glass";
import {
  HUB_ICONS,
  HUB_LANGS,
  HUB_LANG_LABEL,
  type HubLang,
  type HubLink,
} from "@/lib/ig/hub";
import { HUB_THEMES, MAX_HUB_LINKS, MAX_ICON_BYTES, safeHref, type HubConfig, type HubTheme } from "@/lib/ig/config";
import { saveHub } from "./actions";

const LANG_NAME: Record<HubLang, string> = { en: "English", ar: "العربية", ku: "کوردی" };
const ICON_KEYS = Object.keys(HUB_ICONS) as (keyof typeof HUB_ICONS)[];

function Verified({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-label="Verified">
      <path fill="#3897f0" d="M12 1.6l2.6 1.8 3.2-.1 1.1 3 2.6 1.9-.9 3.1.9 3.1-2.6 1.9-1.1 3-3.2-.1L12 22.4l-2.6-1.8-3.2.1-1.1-3L2.5 15.8l.9-3.1-.9-3.1 2.6-1.9 1.1-3 3.2.1z" />
      <path fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" d="M7.8 12.4l2.9 2.8 5.6-5.8" />
    </svg>
  );
}

function Symbol({ link, size = 22 }: { link: Pick<HubLink, "icon" | "customImage">; size?: number }) {
  if (link.icon === "custom" && link.customImage)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={link.customImage} alt="" style={{ width: size, height: size }} className="rounded-md object-cover" />;
  if (link.icon === "brand")
    // eslint-disable-next-line @next/next/no-img-element
    return <img src="/brand/capitres-c-mark.svg" alt="" style={{ width: size * 1.15 }} className="h-auto" />;
  const I = HUB_ICONS[(link.icon === "custom" ? "LinkSimple" : link.icon) as keyof typeof HUB_ICONS];
  return <I size={size} />;
}

const field = `h-10 w-full px-3 ${glassInput}`;

/** Instagram link-page editor: same page as the public /ig, with a live phone preview (language switch on top,
 * real logo, site-style footer). Save publishes to the live page. */
export default function InstagramHubEditor({ initial }: { initial: HubConfig }) {
  const [theme, setTheme] = useState<HubTheme>(initial.theme);
  const th = HUB_THEMES[theme];
  const [verified, setVerified] = useState(initial.verified);
  const [saved, setSaved] = useState<string>(() => JSON.stringify(initial));
  const [pending, startSave] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [device, setDevice] = useState<Device>("mobile");
  const [tagline, setTagline] = useState<Record<HubLang, string>>({ ...initial.tagline });
  const [links, setLinks] = useState<HubLink[]>(initial.links.map((l) => ({ ...l })));
  const [lang, setLang] = useState<HubLang>("en");
  const [open, setOpen] = useState<string | null>(initial.links[0]?.id ?? null);
  const [notice, setNotice] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const uploadFor = useRef<string | null>(null);

  const current: HubConfig = { theme, verified, tagline, links };
  const dirty = JSON.stringify(current) !== saved;
  const bad = links.find((l) => !l.hidden && l.href.trim() !== safeHref(l.href));
  const save = () =>
    startSave(async () => {
      const r = await saveHub(current);
      if (r.ok) { setSaved(JSON.stringify(current)); setMsg({ ok: true, text: "Saved. The live page updates within a minute." }); }
      else setMsg({ ok: false, text: r.error ?? "Could not save." });
    });
  const patch = (id: string, p: Partial<HubLink>) => { setMsg(null); setLinks((ls) => ls.map((l) => (l.id === id ? { ...l, ...p } : l))); };
  const move = (i: number, d: number) =>
    setLinks((ls) => {
      const j = i + d;
      if (j < 0 || j >= ls.length) return ls;
      const n = [...ls];
      n.splice(j, 0, n.splice(i, 1)[0]);
      return n;
    });
  const add = () => {
    const id = `n${Math.random().toString(36).slice(2, 7)}`;
    const e = { en: "", ar: "", ku: "" };
    setLinks((ls) => [...ls, { id, icon: "LinkSimple", href: "https://", primary: false, hidden: false, title: { en: "New button", ar: "زر جديد", ku: "دوگمەی نوێ" }, text: e }]);
    setOpen(id);
  };
  const onFile = (file: File | undefined) => {
    const id = uploadFor.current;
    if (!file || !id) return;
    if (!/^image\/(png|jpe?g|webp|svg\+xml)$/.test(file.type) || file.size > MAX_ICON_BYTES) {
      setNotice("Use a PNG, JPG, WebP or SVG under 150 KB.");
      return;
    }
    setNotice(null);
    const r = new FileReader();
    r.onload = () => patch(id, { icon: "custom", customImage: String(r.result) });
    r.readAsDataURL(file);
  };

  const rtl = lang !== "en";
  const hub = (
        <div lang={lang} dir={rtl ? "rtl" : "ltr"} className={`site-font ${th.page}`}>
          <div className="px-5 pt-5">
            <div className="flex items-center justify-between">
              <a href="https://www.instagram.com/capitres" target="_blank" rel="noopener noreferrer" aria-label="Capitres on Instagram">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={th.logo} alt="Capitres" className="h-3.5 w-auto" />
              </a>
              <div className={`flex items-center gap-0.5 rounded-full border p-0.5 ${th.pill}`}>
                {HUB_LANGS.map((l) => (
                  <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)} className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold ${lang === l ? th.langOn : th.langOff}`}>{HUB_LANG_LABEL[l]}</button>
                ))}
              </div>
            </div>
            <div className="mt-7 text-center">
              <a href="https://www.instagram.com/capitres" target="_blank" rel="noopener noreferrer" aria-label="Open Capitres on Instagram" className="mx-auto block w-fit">
                <span className="block rounded-full p-[3px] shadow-[0_20px_50px_-15px_rgba(225,48,108,0.55)]" style={{ background: "linear-gradient(45deg,#f9b233,#e1306c 45%,#833ab4)" }}>
                  <span className="block rounded-full p-[3px]" style={{ background: th.bg }}>
                    <span className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-b from-[#1c1b1a] to-[#0b0a09]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/brand/capitres-c-mark.svg" alt="" className="h-auto w-14" />
                    </span>
                  </span>
                </span>
              </a>
              <p className="mt-4 inline-flex items-center gap-1.5 text-base font-bold">capitres {verified && <Verified className="h-[18px] w-[18px]" />}</p>
              <p className={`mx-auto mt-1 max-w-[16rem] text-xs ${th.tag}`}>{tagline[lang]}</p>
            </div>
            <ul className="mt-6 space-y-2.5 pb-8">
              {links.filter((l) => !l.hidden && l.title[lang].trim() !== "").map((l) => (
                <li key={l.id} className={`flex items-center gap-3.5 rounded-2xl border px-3.5 py-3 ${l.primary ? th.primary : th.card}`}>
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${l.primary ? th.iconPrimary : th.icon}`}><Symbol link={l} size={20} /></span>
                  <span className="min-w-0">
                    <span className="block text-sm leading-tight font-semibold">{l.title[lang]}</span>
                    {l.text[lang] && <span className={`block text-[11px] ${l.primary ? th.textPrimary : th.text}`}>{l.text[lang]}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          {/* Site-style footer */}
          <div className="border-t border-white/10 bg-[#0b0a09] px-5 py-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-white.svg" alt="" className="h-3 w-auto opacity-90" />
            <div className="mt-4 grid grid-cols-2 gap-3 text-[11px] text-white/60">
              <div className="space-y-1.5"><p className="font-semibold tracking-wider text-white/90 uppercase">Shop</p><p>Shop all</p><p>New arrivals</p><p>Collections</p></div>
              <div className="space-y-1.5"><p className="font-semibold tracking-wider text-white/90 uppercase">Help</p><p>Size guide</p><p>Shipping &amp; returns</p><p>Privacy</p></div>
            </div>
            <p className="mt-4 text-[10px] text-white/40">© Capitres. Secure payments via Wayl.</p>
          </div>
        </div>
  );

  return (
    <div className={`grid grid-cols-[minmax(0,1fr)] gap-6 ${device === "mobile" ? "xl:grid-cols-[minmax(0,1fr)_400px]" : ""}`}>
      <div className="space-y-5">
        <section className={`${glassCard} space-y-4 p-5`}>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Profile</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">The round picture is the Capitres logo, and tapping it opens your Instagram.</p>
          <div>
            <span className="mb-1.5 block text-xs text-slate-500 dark:text-slate-400">Page colours</span>
            <div className="inline-flex gap-1 rounded-full bg-slate-200/70 p-1 dark:bg-slate-700/60" role="group" aria-label="Page colours">
              {(["dark", "light"] as const).map((v) => (
                <button key={v} type="button" aria-pressed={theme === v} onClick={() => { setTheme(v); setMsg(null); }} className={`h-9 cursor-pointer rounded-full px-5 text-sm font-semibold capitalize ${theme === v ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "text-slate-600 dark:text-slate-300"}`}>{v === "dark" ? "Dark" : "Light"}</button>
              ))}
            </div>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
            <input type="checkbox" checked={verified} onChange={(e) => { setVerified(e.target.checked); setMsg(null); }} />
            Show the verified check <Verified className="h-4 w-4" />
          </label>
          {HUB_LANGS.map((l) => (
            <label key={l} className="block text-sm">
              <span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Tagline ({LANG_NAME[l]})</span>
              <input value={tagline[l]} dir={l === "en" ? "ltr" : "rtl"} maxLength={90} onChange={(e) => { setMsg(null); setTagline((t) => ({ ...t, [l]: e.target.value })); }} className={field} />
            </label>
          ))}
        </section>

        <section className={`${glassCard} p-5`}>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Buttons <span className="ms-1 text-xs font-normal text-slate-500">{links.length}/{MAX_HUB_LINKS}</span></h2>
            <button type="button" onClick={add} disabled={links.length >= MAX_HUB_LINKS} className={`flex h-9 cursor-pointer items-center gap-1.5 px-4 text-sm font-medium text-slate-700 disabled:opacity-50 dark:text-slate-200 ${glassButtonSecondary}`}>
              <Plus size={14} /> Add button
            </button>
          </div>
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
          {notice && <p className="mb-3 rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300">{notice}</p>}
          <ul className="space-y-2.5">
            {links.map((l, i) => {
              const expanded = open === l.id;
              return (
                <li key={l.id} className={`rounded-2xl border border-white/40 bg-white/40 p-3 dark:border-white/10 dark:bg-white/5 ${l.hidden ? "opacity-60" : ""}`}>
                  <div className="flex items-center gap-2">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1B3445]/10 text-[#2A4A61] dark:bg-[#8FC7EF]/15 dark:text-[#8FC7EF]"><Symbol link={l} size={18} /></span>
                    <button type="button" onClick={() => setOpen(expanded ? null : l.id)} className="min-w-0 flex-1 cursor-pointer truncate text-start text-sm font-medium text-slate-800 dark:text-slate-100">
                      {l.title[lang] || "Untitled"}
                      {l.primary && <span className="ms-2 rounded-full bg-[#1B3445] px-2 py-0.5 text-[10px] font-bold text-white dark:bg-[#8FC7EF] dark:text-[#0B1620]">Main</span>}
                      {l.hidden && <span className="ms-2 rounded-full bg-slate-500/20 px-2 py-0.5 text-[10px] font-bold text-slate-500">Hidden</span>}
                    </button>
                    <button type="button" aria-label="Move up" onClick={() => move(i, -1)} className="cursor-pointer rounded-full p-1.5 text-slate-500 hover:bg-white/60 dark:hover:bg-white/10"><ArrowUp size={14} /></button>
                    <button type="button" aria-label="Move down" onClick={() => move(i, 1)} className="cursor-pointer rounded-full p-1.5 text-slate-500 hover:bg-white/60 dark:hover:bg-white/10"><ArrowDown size={14} /></button>
                    <button type="button" aria-label="Remove" onClick={() => setLinks((ls) => ls.filter((x) => x.id !== l.id))} className="cursor-pointer rounded-full p-1.5 text-red-500 hover:bg-red-500/10"><Trash size={14} /></button>
                  </div>
                  {expanded && (
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <label className="block text-sm sm:col-span-2">
                        <span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Address</span>
                        <input value={l.href} dir="ltr" onChange={(e) => patch(l.id, { href: e.target.value })} className={field} />
                      </label>
                      <div className="sm:col-span-2">
                        <span className="mb-1.5 block text-xs text-slate-500 dark:text-slate-400">Symbol</span>
                        <div className="flex flex-wrap gap-1.5">
                          <button type="button" aria-label="Capitres logo" title="Capitres logo" aria-pressed={l.icon === "brand"} onClick={() => patch(l.id, { icon: "brand" })} className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border ${l.icon === "brand" ? "border-[#1B3445] bg-[#1B3445] text-white dark:border-[#8FC7EF] dark:bg-[#8FC7EF]" : "border-slate-300/60 dark:border-white/15"}`}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src="/brand/capitres-c-mark.svg" alt="" className="h-auto w-5" />
                          </button>
                          {ICON_KEYS.map((k) => {
                            const K = HUB_ICONS[k];
                            const on = l.icon === k;
                            return (
                              <button key={k} type="button" aria-label={k} title={k.replace(/([A-Z])/g, " $1").trim()} aria-pressed={on} onClick={() => patch(l.id, { icon: k })} className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border ${on ? "border-[#1B3445] bg-[#1B3445] text-white dark:border-[#8FC7EF] dark:bg-[#8FC7EF] dark:text-[#0B1620]" : "border-slate-300/60 text-slate-600 dark:border-white/15 dark:text-slate-300"}`}>
                                <K size={17} />
                              </button>
                            );
                          })}
                          <button type="button" onClick={() => { uploadFor.current = l.id; fileRef.current?.click(); }} className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-medium ${l.icon === "custom" ? "border-[#1B3445] bg-[#1B3445] text-white dark:border-[#8FC7EF] dark:bg-[#8FC7EF] dark:text-[#0B1620]" : "border-dashed border-slate-400/60 text-slate-600 dark:border-white/25 dark:text-slate-300"}`}>
                            <UploadSimple size={14} /> Your own
                          </button>
                        </div>
                      </div>
                      <label className="block text-sm">
                        <span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Title ({LANG_NAME[lang]})</span>
                        <input value={l.title[lang]} dir={rtl ? "rtl" : "ltr"} onChange={(e) => patch(l.id, { title: { ...l.title, [lang]: e.target.value } })} className={field} />
                      </label>
                      <label className="block text-sm">
                        <span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Small text ({LANG_NAME[lang]})</span>
                        <input value={l.text[lang]} dir={rtl ? "rtl" : "ltr"} onChange={(e) => patch(l.id, { text: { ...l.text, [lang]: e.target.value } })} className={field} />
                      </label>
                      <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-200"><input type="checkbox" checked={l.primary} onChange={(e) => setLinks((ls) => ls.map((x) => ({ ...x, primary: x.id === l.id ? e.target.checked : false })))} /> Main (highlighted) button</label>
                      <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-200"><input type="checkbox" checked={l.hidden} onChange={(e) => patch(l.id, { hidden: e.target.checked })} /> Hide for now</label>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-300/40 pt-4 dark:border-white/10">
            <button type="button" onClick={save} disabled={!dirty || pending || !!bad} className="h-10 cursor-pointer rounded-full bg-[#1B3445] px-6 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60">{pending ? "Saving..." : "Save"}</button>
            <a href="/en/ig" target="_blank" rel="noopener noreferrer" className={`flex h-10 items-center gap-2 px-5 text-sm font-medium text-slate-700 dark:text-slate-200 ${glassButtonSecondary}`}>
              <ArrowSquareOut size={15} /> Open the live page
            </a>
            {bad && <span role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">&ldquo;{bad.title.en || bad.href}&rdquo;: the address must start with / or https://</span>}
            {msg && <span role="status" className={`text-xs font-medium ${msg.ok ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>{msg.text}</span>}
            {dirty && !msg && !bad && <span className="text-xs text-slate-500 dark:text-slate-400">You have changes that are not saved yet.</span>}
          </div>
        </section>
      </div>

      {/* Live phone preview: mirrors the public /ig page */}
      <aside className={device === "mobile" ? "xl:sticky xl:top-28 xl:self-start" : ""}>
        <DeviceToggle value={device} onChange={setDevice} />
        {device === "mobile" ? <PhoneFrame barBg={th.bg} tone={theme === "light" ? "dark" : "light"} rtl={rtl}>{hub}</PhoneFrame> : (
          <BrowserFrame url={`capitres.com/${lang}/ig`} bg={th.bg} rtl={rtl}><div className="mx-auto max-w-[520px]">{hub}</div></BrowserFrame>
        )}
      </aside>
    </div>
  );
}
