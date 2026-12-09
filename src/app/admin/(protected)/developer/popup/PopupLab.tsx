"use client";

import { useEffect, useState } from "react";
import { ArrowClockwise, ArrowRight } from "@phosphor-icons/react";
import SignupPopup, { POPUP_DESIGNS, type PopupDesign, type PopupLang, type PopupMode } from "@/components/popup/SignupPopup";
import PhoneFrame from "../../components/PhoneFrame";
import { BrowserFrame, DeviceToggle, type Device } from "../../components/DeviceFrame";
import { glassCard } from "../../../glass";

type Prod = { slug: string; title: string; image: string | null };
type Where = "product" | "shop" | "collections" | "journal" | "home";
const WHERE: { id: Where; label: string; path: string }[] = [
  { id: "product", label: "A product page", path: "" },
  { id: "shop", label: "Shop all", path: "/shop" },
  { id: "collections", label: "Collections", path: "/collections" },
  { id: "journal", label: "Journal", path: "/blog" },
  { id: "home", label: "Home (never shows)", path: "" },
];

const chip = (on: boolean) => `h-8 cursor-pointer rounded-full px-3.5 text-xs font-medium transition-colors ${on ? "bg-[#1B3445] text-white dark:bg-[#8FC7EF] dark:text-[#0B1620]" : "bg-white/40 text-slate-600 dark:bg-white/10 dark:text-slate-300"}`;

type Page = { id: Where; label: string; path: string; product: Prod | null };

/** One simulated visit. Rules being tested: never on the home page, closed means gone from that page only, and on a product page it
 * shows THAT product. It is remounted (via `key`) for every setting change or "New session". */
function Stage({ device, design, lang, mode, delay, pages, fallback }: { device: Device; design: PopupDesign; lang: PopupLang; mode: PopupMode; delay: number; pages: Page[]; fallback: Prod | null }) {
  const [s, setS] = useState({ at: 0, ms: 0, shownAt: null as number | null, closed: false });
  useEffect(() => {
    const id = setInterval(() => {
      setS((v) => {
        const ms = v.ms + 100;
        const eligible = pages[v.at].id !== "home";
        const shownAt = v.shownAt === null && eligible && ms >= delay * 1000 ? v.at : v.shownAt;
        return { ...v, ms: Math.min(ms, 60000), shownAt };
      });
    }, 100);
    return () => clearInterval(id);
  }, [delay, pages]);

  const cur = pages[s.at];
  const open = s.shownAt === s.at && !s.closed;
  const left = Math.max(0, Math.ceil((delay * 1000 - s.ms) / 1000));
  const next = () => setS((v) => ({ at: (v.at + 1) % pages.length, ms: 0, shownAt: null, closed: false }));
  const shownPage = s.shownAt !== null ? pages[s.shownAt] : null;
  const src = `/${lang}${cur.path}`;
  const photo = cur.product?.image ?? fallback?.image ?? null;

  const status =
    cur.id === "home" && s.shownAt === null ? "Home page: the popup stays away here. Go to the next page."
    : open ? "Popup is showing."
    : shownPage ? `Closed on ${shownPage.label.replace(" (never shows)", "")}. It stays away from this page. Go to the next page.`
    : `Page opened. Popup arrives in ${left}s…`;

  const view = (h: number) => (
    <div className="relative bg-white" style={{ height: h }}>
      <iframe key={src} src={src} title="Website" className="absolute inset-0 h-full w-full border-0" />
      {open && <SignupPopup design={design} lang={lang} mode={mode} image={photo} productName={cur.product?.title ?? null} onClose={() => setS((v) => ({ ...v, closed: true }))} />}
    </div>
  );

  return (
    <div>
      <p className="mb-1 text-center text-xs text-slate-500 dark:text-slate-400" aria-live="polite">{status}</p>
      <p className="mb-3 text-center text-[11px] text-slate-400 dark:text-slate-500">Now on: {cur.label}{cur.product ? ` (${cur.product.title})` : ""}</p>
      <div className="mb-3 flex justify-center">
        <button type="button" onClick={next} className="flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-white/40 px-3.5 text-xs font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300">Go to the next page, same session <ArrowRight size={13} /></button>
      </div>
      {device === "mobile" ? (
        <PhoneFrame barBg="#ffffff" tone="dark">{view(750)}</PhoneFrame>
      ) : (
        <BrowserFrame url={`capitres.com${src.replace(/^\/(en|ar|ku)/, "")}`} height={640}>{view(640)}</BrowserFrame>
      )}
    </div>
  );
}

export default function PopupLab({ products }: { products: Prod[] }) {
  const [design, setDesign] = useState<PopupDesign>("classic");
  const [device, setDevice] = useState<Device>("mobile");
  const [lang, setLang] = useState<PopupLang>("en");
  const [mode, setMode] = useState<PopupMode>({ email: "required", phone: "off" });
  const [delay, setDelay] = useState(3);
  const [where, setWhere] = useState<Where>("product");
  const [pick, setPick] = useState(0);
  const [run, setRun] = useState(0);
  const bump = () => setRun((r) => r + 1);

  const prod = products[pick] ?? null;
  const first: Page = where === "product"
    ? { id: "product", label: prod ? "Product page" : "Shop all", path: prod ? `/products/${prod.slug}` : "/shop", product: prod }
    : { ...WHERE.find((x) => x.id === where)!, product: null };
  // The rest of a visit: the pages a shopper might open next, in the same session.
  const rest: Page[] = (["home", "shop", "collections"] as Where[]).filter((id) => id !== first.id).map((id) => ({ ...WHERE.find((x) => x.id === id)!, product: null }));
  const pages = [first, ...rest];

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
              <button key={o.id} type="button" aria-pressed={on} onClick={() => { setDesign(o.id); bump(); }} className={`cursor-pointer rounded-2xl border p-4 text-start transition-all ${on ? "border-[#1B3445] bg-[#1B3445]/10 ring-2 ring-[#1B3445] dark:border-[#8FC7EF] dark:bg-[#8FC7EF]/10 dark:ring-[#8FC7EF]" : "border-white/40 hover:border-[#5A7387] dark:border-white/10"}`}>
                <span className="flex items-center gap-2"><span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{o.name}</span>{o.id === "classic" && <span className="rounded-full bg-[#1B3445] px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase dark:bg-[#8FC7EF] dark:text-[#0B1620]">Chosen</span>}</span>
                <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{o.note}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className={`${glassCard} space-y-3 p-5`}>
        <div className={row}><span className={label}>Language</span>{(["en", "ar", "ku"] as const).map((l) => <button key={l} type="button" aria-pressed={lang === l} onClick={() => { setLang(l); bump(); }} className={chip(lang === l)}>{l === "en" ? "EN" : l === "ar" ? "عربي" : "کوردی"}</button>)}</div>
        {([["Email", "email"], ["WhatsApp", "phone"]] as const).map(([name, k]) => (
          <div key={k} className={row}><span className={label}>{name}</span>
            {(["off", "optional", "required"] as const).map((m) => <button key={m} type="button" aria-pressed={mode[k] === m} onClick={() => { setMode((cur) => { const n = { ...cur, [k]: m }; if (n.email === "off" && n.phone === "off") n[k === "email" ? "phone" : "email"] = "required"; return n; }); bump(); }} className={chip(mode[k] === m)}>{m[0].toUpperCase() + m.slice(1)}</button>)}
          </div>
        ))}
        <div className={row}><span className={label}>Visitor starts on</span>
          {WHERE.map((x) => <button key={x.id} type="button" aria-pressed={where === x.id} onClick={() => { setWhere(x.id); bump(); }} className={chip(where === x.id)}>{x.label}</button>)}
        </div>
        {where === "product" && products.length > 0 && (
          <div className={row}><span className={label}>Which product</span>
            {products.map((p, i) => <button key={p.slug} type="button" aria-pressed={pick === i} onClick={() => { setPick(i); bump(); }} className={chip(pick === i)}>{p.title}</button>)}
          </div>
        )}
        <div className={row}><label className={label} htmlFor="delay">Appears after</label><input id="delay" type="range" min={1} max={10} value={delay} onChange={(e) => { setDelay(Number(e.target.value)); bump(); }} className="w-40 accent-[#1B3445] dark:accent-[#8FC7EF]" /><span className="w-10 text-xs font-semibold text-slate-700 tabular-nums dark:text-slate-200">{delay} s</span></div>
        <ul className="list-disc space-y-0.5 ps-5 text-xs text-slate-500 dark:text-slate-400">
          <li>Never on the home page.</li>
          <li>On a product page it shows that product, whole, with its name.</li>
          <li>If you close it, it does not come back on that page. On the next product it appears again after the delay, until the person signs up. &ldquo;New session&rdquo; starts again.</li>
        </ul>
      </section>

      <div>
        <div className="mb-3 flex flex-wrap items-center justify-center gap-3">
          <DeviceToggle value={device} onChange={(d) => { setDevice(d); bump(); }} />
          <button type="button" onClick={bump} className="mb-3 flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-white/40 px-3.5 text-xs font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300"><ArrowClockwise size={13} /> New session</button>
        </div>
        <Stage key={run} device={device} design={design} lang={lang} mode={mode} delay={delay} pages={pages} fallback={products[0] ?? null} />
      </div>
    </div>
  );
}
