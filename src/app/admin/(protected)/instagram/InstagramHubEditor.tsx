"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Gift,
  InstagramLogo,
  LinkSimple,
  MapPin,
  Percent,
  Plus,
  ShoppingBag,
  Trash,
  Truck,
  WhatsappLogo,
} from "@phosphor-icons/react";
import { glassButtonSecondary, glassCard, glassInput } from "../../glass";

const LANGS = ["en", "ar", "ku"] as const;
type Lang = (typeof LANGS)[number];
const LANG_LABEL: Record<Lang, string> = { en: "English", ar: "العربية", ku: "کوردی" };

const ICONS = { ShoppingBag, Percent, Gift, WhatsappLogo, InstagramLogo, MapPin, Truck, LinkSimple } as const;
type IconKey = keyof typeof ICONS;

type HubLink = {
  id: string;
  icon: IconKey;
  href: string;
  primary: boolean;
  hidden: boolean;
  title: Record<Lang, string>;
  text: Record<Lang, string>;
};

const L = (en: string, ar: string, ku: string) => ({ en, ar, ku });

const SAMPLE_LINKS: HubLink[] = [
  { id: "a", icon: "ShoppingBag", href: "https://capitres.com/en/shop", primary: true, hidden: false, title: L("Shop the collection", "تسوق المجموعة", "کۆمەڵەکە بکڕە"), text: L("Fashion inspired by football", "أزياء مستوحاة من كرة القدم", "مۆدێل لە فوتبۆڵەوە") },
  { id: "b", icon: "Percent", href: "https://capitres.com/en/member", primary: false, hidden: false, title: L("10% off for members", "خصم 10٪ للأعضاء", "٪١٠ داشکاندن بۆ ئەندامان"), text: L("Join the Capitres club", "انضم إلى نادي كابيترس", "بەشداربە لە کلوبی کاپیترەس") },
  { id: "c", icon: "Gift", href: "https://capitres.com/en/pre-order", primary: false, hidden: false, title: L("Private pre-order", "طلب مسبق خاص", "پێش‌داواکاری تایبەت"), text: L("Early access, 10,000 IQD off", "وصول مبكر وخصم 10,000 د.ع", "دەستپێگەیشتنی زوو، ١٠٬٠٠٠ دینار کەمتر") },
  { id: "d", icon: "WhatsappLogo", href: "https://wa.me/9647000000000", primary: false, hidden: false, title: L("Chat on WhatsApp", "تواصل عبر واتساب", "لە واتساپ قسە بکە"), text: L("Sizes, orders, anything", "المقاسات والطلبات", "قەبارە و داواکاری") },
  { id: "e", icon: "Truck", href: "https://capitres.com/en/delivery", primary: false, hidden: true, title: L("Delivery & returns", "التوصيل والإرجاع", "گەیاندن و گەڕاندنەوە"), text: L("Across Iraq and worldwide", "داخل العراق وحول العالم", "لە عێراق و جیهان") },
];

function VerifiedCheck({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-label="Verified">
      <path
        fill="#3897f0"
        d="M12 1.6l2.6 1.8 3.2-.1 1.1 3 2.6 1.9-.9 3.1.9 3.1-2.6 1.9-1.1 3-3.2-.1L12 22.4l-2.6-1.8-3.2.1-1.1-3L2.5 15.8l.9-3.1-.9-3.1 2.6-1.9 1.1-3 3.2.1z"
      />
      <path fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" d="M7.8 12.4l2.9 2.8 5.6-5.8" />
    </svg>
  );
}

const field = `h-10 w-full px-3 ${glassInput}`;

/** Instagram link-page editor — same idea as the Hussam/Growli link page: ordered buttons, icons, a primary
 * button, and a live phone preview with the verified check. Sample content, nothing is saved yet. */
export default function InstagramHubEditor() {
  const [name, setName] = useState("capitres");
  const [verified, setVerified] = useState(true);
  const [tagline, setTagline] = useState<Record<Lang, string>>(
    L("Fashion Inspired by Football", "أزياء مستوحاة من كرة القدم", "مۆدێل لە فوتبۆڵەوە وەرگیراوە"),
  );
  const [links, setLinks] = useState<HubLink[]>(SAMPLE_LINKS);
  const [lang, setLang] = useState<Lang>("en");
  const [open, setOpen] = useState<string | null>("a");

  const patch = (id: string, p: Partial<HubLink>) => setLinks((ls) => ls.map((l) => (l.id === id ? { ...l, ...p } : l)));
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
    setLinks((ls) => [...ls, { id, icon: "LinkSimple", href: "https://", primary: false, hidden: false, title: L("New button", "زر جديد", "دوگمەی نوێ"), text: L("", "", "") }]);
    setOpen(id);
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-5">
        <section className={`${glassCard} space-y-4 p-5`}>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Profile</h2>
          <label className="block text-sm">
            <span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} className={field} maxLength={40} />
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
            <input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} />
            Show the verified check <VerifiedCheck className="h-4 w-4" />
          </label>
          {LANGS.map((l) => (
            <label key={l} className="block text-sm">
              <span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Tagline ({LANG_LABEL[l]})</span>
              <input
                value={tagline[l]}
                dir={l === "en" ? "ltr" : "rtl"}
                onChange={(e) => setTagline((t) => ({ ...t, [l]: e.target.value }))}
                className={field}
                maxLength={90}
              />
            </label>
          ))}
        </section>

        <section className={`${glassCard} p-5`}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Buttons</h2>
            <button
              type="button"
              onClick={add}
              disabled={links.length >= 12}
              className={`flex h-9 cursor-pointer items-center gap-1.5 px-4 text-sm font-medium text-slate-700 disabled:opacity-50 dark:text-slate-200 ${glassButtonSecondary}`}
            >
              <Plus size={14} /> Add button
            </button>
          </div>
          <ul className="space-y-2.5">
            {links.map((l, i) => {
              const Icon = ICONS[l.icon];
              const expanded = open === l.id;
              return (
                <li key={l.id} className={`rounded-2xl border border-white/40 bg-white/40 p-3 dark:border-white/10 dark:bg-white/5 ${l.hidden ? "opacity-60" : ""}`}>
                  <div className="flex items-center gap-2">
                    <Icon size={20} className="shrink-0 text-[#2A4A61] dark:text-[#8FC7EF]" />
                    <button type="button" onClick={() => setOpen(expanded ? null : l.id)} className="min-w-0 flex-1 cursor-pointer truncate text-start text-sm font-medium text-slate-800 dark:text-slate-100">
                      {l.title[lang] || "Untitled"}
                      {l.primary && <span className="ms-2 rounded-full bg-[#1B3445] px-2 py-0.5 text-[10px] font-bold text-white dark:bg-[#8FC7EF] dark:text-[#0B1620]">Main</span>}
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
                        <span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Symbol</span>
                        <div className="flex flex-wrap gap-1.5">
                          {(Object.keys(ICONS) as IconKey[]).map((k) => {
                            const K = ICONS[k];
                            const on = l.icon === k;
                            return (
                              <button key={k} type="button" aria-label={k} aria-pressed={on} onClick={() => patch(l.id, { icon: k })} className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border ${on ? "border-[#1B3445] bg-[#1B3445] text-white dark:border-[#8FC7EF] dark:bg-[#8FC7EF] dark:text-[#0B1620]" : "border-slate-300/60 text-slate-600 dark:border-white/15 dark:text-slate-300"}`}>
                                <K size={17} />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <label className="block text-sm">
                        <span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Title ({LANG_LABEL[lang]})</span>
                        <input value={l.title[lang]} dir={lang === "en" ? "ltr" : "rtl"} onChange={(e) => patch(l.id, { title: { ...l.title, [lang]: e.target.value } })} className={field} />
                      </label>
                      <label className="block text-sm">
                        <span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Small text ({LANG_LABEL[lang]})</span>
                        <input value={l.text[lang]} dir={lang === "en" ? "ltr" : "rtl"} onChange={(e) => patch(l.id, { text: { ...l.text, [lang]: e.target.value } })} className={field} />
                      </label>
                      <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-200"><input type="checkbox" checked={l.primary} onChange={(e) => patch(l.id, { primary: e.target.checked })} /> Main (highlighted) button</label>
                      <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-200"><input type="checkbox" checked={l.hidden} onChange={(e) => patch(l.id, { hidden: e.target.checked })} /> Hide for now</label>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-300/40 pt-4 dark:border-white/10">
            <button type="button" disabled className="h-10 cursor-not-allowed rounded-full bg-[#1B3445]/60 px-6 text-sm font-semibold text-white">
              Save
            </button>
            <span className="text-xs text-slate-500 dark:text-slate-400">Saving and publishing switch on when this page goes live. Nothing here is stored yet.</span>
          </div>
        </section>
      </div>

      {/* Live phone preview */}
      <aside className="xl:sticky xl:top-28 xl:self-start">
        <div className="mb-3 flex items-center justify-center gap-1.5">
          {LANGS.map((l) => (
            <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)} className={`h-8 cursor-pointer rounded-full px-3.5 text-xs font-medium ${lang === l ? "bg-[#1B3445] text-white dark:bg-[#8FC7EF] dark:text-[#0B1620]" : "bg-white/40 text-slate-600 dark:bg-white/10 dark:text-slate-300"}`}>
              {LANG_LABEL[l]}
            </button>
          ))}
        </div>
        <div dir={lang === "en" ? "ltr" : "rtl"} className="mx-auto w-full max-w-[340px] rounded-[2.4rem] border-[6px] border-[#0B1620] bg-gradient-to-b from-[#f4f1ec] to-[#e4e9ef] px-5 pt-10 pb-8 text-[#0B1620] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)]">
          <div className="text-center">
            <div className="mx-auto h-24 w-24 rounded-full p-[3px]" style={{ background: "linear-gradient(45deg,#f9b233,#e1306c 45%,#833ab4)" }}>
              <div className="h-full w-full rounded-full bg-[#f4f1ec] p-[3px]">
                <div className="flex h-full w-full items-center justify-center rounded-full bg-[#0B1620] text-2xl font-black tracking-tight text-white">C</div>
              </div>
            </div>
            <p className="mt-4 inline-flex items-center gap-1.5 text-xl font-bold">
              {name || "—"}
              {verified && <VerifiedCheck className="h-5 w-5 shrink-0" />}
            </p>
            <p className="mx-auto mt-1 max-w-[16rem] text-sm text-[#5A7387]">{tagline[lang]}</p>
          </div>
          <ul className="mt-6 space-y-2.5">
            {links.filter((l) => !l.hidden && l.title[lang].trim() !== "").map((l) => {
              const Icon = ICONS[l.icon];
              return (
                <li key={l.id} className={`flex items-center gap-3 rounded-2xl border px-3.5 py-3 ${l.primary ? "border-[#1B3445] bg-[#1B3445] text-white" : "border-[#1B3445]/15 bg-white/70"}`}>
                  <Icon size={22} className="shrink-0" />
                  <span className="min-w-0">
                    <span className="block text-sm leading-tight font-semibold">{l.title[lang]}</span>
                    {l.text[lang] && <span className="block text-xs opacity-70">{l.text[lang]}</span>}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
        <p className="mt-3 text-center text-xs text-slate-500 dark:text-slate-400">Live preview — updates as you type</p>
      </aside>
    </div>
  );
}
