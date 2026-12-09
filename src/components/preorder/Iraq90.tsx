"use client";

import { useEffect, useState } from "react";
import OrderPanel, { type Skin } from "./OrderPanel";
import type { OfferLang, OfferProduct } from "./types";

const IMG = "/drop/iraq90";
const RED = "#b5121b";

type Copy = {
  tag: string; first: string; heroSub: string;
  storyTitle: string; storyBody: string; slogan: string; sloganSub: string;
  detailsTitle: string; details: [string, string][];
  price: string; was: string; spots: string; size: string; pieceDetails: string; reserve: string; reserveNote: string;
  close: string; closeUp: string; team: string; teamRows: [string, string][];
  guide: string; guideRows: [string, string[]][]; guideNote: string;
  colours: string; reserveShort: string; ended: string; held: string; of: string; iqd: string; panelTitle: string; closeBtn: string;
};

const SLOGAN_AR = "احنا هيچي، احنا العراق"; // exactly as printed on the label
const C: Record<OfferLang, Copy> = {
  ar: {
    tag: "دعوة خاصة", first: "لأول ٥٠ حجز", heroSub: "الحجز المسبق مفتوح لساعة وحدة.",
    storyTitle: "نفس جاكيت التأهل. بقصّة أعرض.",
    storyBody: "Oversized Boxy بكتف نازل ويياقة Funnel عالية ١٠٫٥ سم. نايلون تفتا 180–210 GSM مصبوغ بعد الخياطة، وبطانة Bemberg سودة بملمس بارد.",
    slogan: "احنا هيچي، احنا العراق", sloganSub: "مكتوبة على الليبل الداخلي",
    detailsTitle: "التفاصيل",
    details: [
      ["الأكتاف", "ثلاث قطع مقصوصة ومخيطة، مو طباعة. أحمر ١٣ سم وأبيض ١١ سم بزاوية ٤٥°."],
      ["الشعار و90s", "C مطرّز ساتان على الصدر، و90s مطرّزة على الياقة من ورا."],
      ["الظهر", "IRAQ بحروف Twill مخيطة ومطرّزة الحواف."],
      ["الكم والحاشية", "أساور مكشكشة بثلاث صفوف مطاط، وحبل بقفل أسود بالحاشية."],
    ],
    price: "سعر الدعوة", was: "بدل", spots: "سعر الدعوة لأول ٥٠ حجز · المتبقي أقل من ٥", size: "القياس", pieceDetails: "تفاصيل القطعة",
    reserve: "احجز قطعتك · قياس", reserveNote: "أصحاب الحجز يستلمون أول دفعة.",
    close: "من قريب", closeUp: "CLOSE-UP", team: "TEAM SHEET",
    teamRows: [
      ["القماش", "نايلون تفتا ١٠٠٪، 180–210 GSM، مصبوغ بعد الخياطة"],
      ["البطانة", "Bemberg (Cupro) سودة، وجيب داخلي"],
      ["السحّاب", "يفتح من الطرفين، أسود مطفي، وفوقه غطاء كامل بكبسات مخفية"],
      ["القصّة", "Oversized Boxy، الكتف نازل، للشباب والبنات"],
    ],
    guide: "SIZE GUIDE (CM)",
    guideRows: [["عرض الصدر", ["60", "64", "68", "72"]], ["الطول", ["66", "68", "70", "72"]], ["الكم", ["82", "83.5", "85", "86.5"]]],
    guideNote: "القصّة واسعة. إذا تحبها مضبوطة، انزل قياس.",
    colours: "اللون: أسود · أحمر · أبيض", reserveShort: "احجز", ended: "انتهى الوقت. اطلب رابطاً جديداً.", held: "الحجز مفتوح", of: "/", iqd: "د.ع",
    panelTitle: "احجز قطعتك", closeBtn: "إغلاق",
  },
  en: {
    tag: "Private invite", first: "First 50 bookings", heroSub: "Pre-order is open for one hour only.",
    storyTitle: "The qualifier jacket, cut wider.",
    storyBody: "Oversized boxy fit with a dropped shoulder and a 10.5 cm high funnel collar. 180–210 GSM taffeta nylon, piece-dyed after sewing, lined in black Bemberg with a cool hand-feel.",
    slogan: "That's how we are. We are Iraq.", sloganSub: "Written on the inside label",
    detailsTitle: "Details",
    details: [
      ["Shoulders", "Three cut-and-sewn panels, not printed. Red 13 cm and white 11 cm at a 45° angle."],
      ["Logo & 90s", "Satin-stitch C on the chest, and 90s embroidered on the back of the collar."],
      ["Back", "IRAQ in sewn twill letters with embroidered edges."],
      ["Cuffs & hem", "Gathered cuffs with three rows of elastic, and a black cord lock at the hem."],
    ],
    price: "Invite price", was: "was", spots: "Invite price for the first 50 bookings · fewer than 5 left", size: "Size", pieceDetails: "Piece details",
    reserve: "Reserve yours · size", reserveNote: "Reservations get the first batch.",
    close: "Close-up", closeUp: "CLOSE-UP", team: "TEAM SHEET",
    teamRows: [
      ["Fabric", "100% taffeta nylon, 180–210 GSM, piece-dyed after sewing"],
      ["Lining", "Black Bemberg (Cupro), with an inside pocket"],
      ["Zip", "Two-way, matte black, with a full storm flap and hidden snaps"],
      ["Fit", "Oversized boxy, dropped shoulder, for men and women"],
    ],
    guide: "SIZE GUIDE (CM)",
    guideRows: [["Chest width", ["60", "64", "68", "72"]], ["Length", ["66", "68", "70", "72"]], ["Sleeve", ["82", "83.5", "85", "86.5"]]],
    guideNote: "The fit is wide. If you like it fitted, go down a size.",
    colours: "Colours: black · red · white", reserveShort: "Reserve", ended: "Time is up. Ask for a new link.", held: "Open for", of: "/", iqd: "IQD",
    panelTitle: "Reserve yours", closeBtn: "Close",
  },
  ku: {
    tag: "بانگهێشتی تایبەت", first: "بۆ یەکەمین ٥٠ حەجز", heroSub: "پێشحەجز تەنها بۆ یەک کاتژمێر کراوەیە.",
    storyTitle: "هەمان جاکێتی کوالیفایەر. بە بڕینێکی فراوانتر.",
    storyBody: "Oversized Boxy بە شانی کەوتوو و یاقەی بەرزی Funnel بە ١٠.٥ سم. نایلۆنی تافتا 180–210 GSM، دوای دروومان ڕەنگکراوە، و بەتانییەکی ڕەشی Bemberg بە هەستێکی ساردەوە.",
    slogan: "ئێمە ئاوایین، ئێمە عێراقین", sloganSub: "لەسەر لێبڵی ناوەوە نووسراوە",
    detailsTitle: "وردەکارییەکان",
    details: [
      ["شانەکان", "سێ پارچەی بڕاو و دووراو، نەک چاپکراو. سووری ١٣ سم و سپی ١١ سم بە گۆشەی ٤٥°."],
      ["لۆگۆ و 90s", "C بە دروومانی ساتان لەسەر سنگ، و 90s لەسەر یاقە لە پشتەوە."],
      ["پشت", "IRAQ بە پیتی Twill دروو و لێوارەکانی نەخشێنراون."],
      ["قۆڵ و کەنار", "قۆڵی چرچاو بە سێ ڕیزی لاستیک، و پەتێک بە قفڵی ڕەش لە کەنار."],
    ],
    price: "نرخی بانگهێشت", was: "لە جیاتی", spots: "نرخی بانگهێشت بۆ یەکەمین ٥٠ حەجز · کەمتر لە ٥ ماوە", size: "قەبارە", pieceDetails: "وردەکاری پارچەکە",
    reserve: "پارچەکەت حەجز بکە · قەبارە", reserveNote: "خاوەن حەجزەکان یەکەم گروپ وەردەگرن.",
    close: "لە نزیکەوە", closeUp: "CLOSE-UP", team: "TEAM SHEET",
    teamRows: [
      ["قوماش", "نایلۆنی تافتا ١٠٠٪، 180–210 GSM، دوای دروومان ڕەنگکراوە"],
      ["بەتانی", "Bemberg (Cupro)ی ڕەش، و گیرفانی ناوەوە"],
      ["زیپ", "لە هەردوو لاوە دەکرێتەوە، ڕەشی مات، لەسەری داپۆشەری تەواو بە دوگمەی شاراوە"],
      ["بڕین", "Oversized Boxy، شانی کەوتوو، بۆ کوڕ و کچ"],
    ],
    guide: "SIZE GUIDE (CM)",
    guideRows: [["پانی سنگ", ["60", "64", "68", "72"]], ["درێژی", ["66", "68", "70", "72"]], ["قۆڵ", ["82", "83.5", "85", "86.5"]]],
    guideNote: "بڕینەکە فراوانە. ئەگەر ئارەزووی لکاوت هەیە، یەک قەبارە بچووکتر بگرە.",
    colours: "ڕەنگ: ڕەش · سوور · سپی", reserveShort: "حەجز", ended: "کات تەواو بوو. لینکێکی نوێ داوا بکە.", held: "کراوەیە بۆ", of: "/", iqd: "د.ع",
    panelTitle: "پارچەکەت حەجز بکە", closeBtn: "داخستن",
  },
};

const pad = (n: number) => String(n).padStart(2, "0");
const fmt = (n: number) => n.toLocaleString("en-US");

const SKIN: Skin = {
  label: "text-black/55",
  rule: "border-black/12",
  chip: (on) => `flex h-10 min-w-12 cursor-pointer items-center justify-center border px-3 text-sm font-bold transition-colors ${on ? "border-black bg-black text-white" : "border-black/25 bg-white hover:border-black"}`,
  step: "flex h-10 w-10 cursor-pointer items-center justify-center border border-black/25 bg-white text-lg transition-colors hover:border-black",
  input: "h-11 w-full border border-black/25 bg-white px-3 text-sm outline-none focus:border-black",
  primary: "flex h-12 w-full cursor-pointer items-center justify-center bg-[#b5121b] text-sm font-bold text-white transition-colors hover:bg-[#8f0e15]",
  ghost: "flex h-10 w-full cursor-pointer items-center justify-center text-xs font-semibold opacity-60 hover:opacity-100",
  panel: "border border-black/12 bg-white",
  note: "bg-[#eceae4]",
  strong: "text-[#b5121b]",
};

/** Photo with a white studio background: multiply lets the page colour show through. */
function Ph({ name, className = "", style, show = true, eager = false }: { name: string; className?: string; style?: React.CSSProperties; show?: boolean; eager?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`${IMG}/${name}.webp`} alt="" loading={eager ? "eager" : "lazy"} decoding="async" draggable={false} className={`pointer-events-none select-none mix-blend-multiply transition-opacity duration-700 ${className}`} style={{ ...style, opacity: show ? 1 : 0 }} />;
}

/** A hard-edged crop of a big photo, like the cut-off panels in the design. */
function Crop({ name, show, className, img, children }: { name: string; show: boolean; className: string; img: string; children?: React.ReactNode }) {
  return (
    <div className={`absolute overflow-hidden ${className}`}>
      <Ph eager show={show} name={name} className={`absolute max-w-none ${img}`} />
      {children}
    </div>
  );
}

export default function Iraq90({
  lang, product, price, discount, deposit, maxQty, who, code, href, timeLeft, replayKey,
}: {
  lang: OfferLang;
  product: OfferProduct;
  price: number;
  discount: number;
  deposit: number;
  maxQty: number;
  who: string;
  code: string;
  href?: string;
  timeLeft: number;
  replayKey?: number;
}) {
  const t = C[lang];
  const rtl = lang !== "en";
  const [slide, setSlide] = useState(0);
  const [open, setOpen] = useState(false);
  const sizes = product.sizes;
  const [size, setSize] = useState<string | null>(sizes.includes("M") ? "M" : (sizes[0] ?? null));
  const over = timeLeft === 0;
  const h = Math.floor(timeLeft / 3600), m = Math.floor((timeLeft % 3600) / 60), s = timeLeft % 60;
  const N = 4;

  useEffect(() => {
    if (open) return;
    const id = setInterval(() => setSlide((i) => (i + 1) % N), 7000);
    return () => clearInterval(id);
  }, [open, slide]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  /** Slide wrappers must not use opacity themselves (that would stop the photos blending into the page). */
  const vis = (i: number): React.CSSProperties => (slide === i ? { visibility: "visible" } : { visibility: "hidden", transitionProperty: "visibility", transitionDelay: "700ms" });
  const go = (d: number) => setSlide((i) => (i + d + N) % N);
  const title = "IRAQ '90 V2 JACKET";

  const priceCard = (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[clamp(1.8rem,7cqw,2.6rem)] leading-[0.95] font-black tracking-tight uppercase" dir="ltr">IRAQ &apos;90<br />V2 JACKET</p>
        </div>
        <div className="text-end">
          <p className="text-[clamp(1.6rem,6cqw,2.2rem)] leading-none font-black tabular-nums" style={{ color: RED }}>{fmt(price)}</p>
          <p className="mt-1 text-xs opacity-60">{t.was} <s className="tabular-nums">{fmt(product.price)}</s> {t.iqd}</p>
        </div>
      </div>
      <p className="mt-4 text-sm opacity-75">{t.spots}</p>
      {sizes.length > 0 && (
        <>
          <p className="mt-5 mb-2 text-xs opacity-60">{t.size}</p>
          <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label={t.size}>
            {sizes.slice(0, 4).map((x) => (
              <button key={x} type="button" role="radio" aria-checked={size === x} onClick={() => setSize(x)} className={`h-11 cursor-pointer border text-sm font-bold transition-colors ${size === x ? "border-black bg-black text-white" : "border-black/20 bg-white hover:border-black"}`}>{x}</button>
            ))}
          </div>
        </>
      )}
      <p className="mt-5 mb-2 text-xs opacity-60">{t.pieceDetails}</p>
      <div className="grid grid-cols-4 gap-2">
        {["logo", "panel", "tag", "iraq"].map((n) => (
          <div key={n} className="aspect-[4/3] overflow-hidden bg-white"><Ph name={n} className="h-full w-full object-cover" /></div>
        ))}
      </div>
      <button type="button" disabled={over} onClick={() => setOpen(true)} className="mt-5 flex h-13 w-full cursor-pointer items-center justify-center gap-2 bg-[#0d0d0d] text-base font-bold text-white transition-colors hover:bg-black disabled:opacity-50">
        {t.reserve} <span dir="ltr">{size ?? ""}</span>
      </button>
      <p className="mt-3 text-xs opacity-60">{t.reserveNote}</p>
    </div>
  );

  const detailList = (
    <div className="border-s-2 ps-5" style={{ borderColor: RED }}>
      <h2 className="text-2xl font-black">{t.detailsTitle}</h2>
      <dl className="mt-3 space-y-3">
        {t.details.map(([k, v]) => (
          <div key={k}><dt className="text-[15px] font-bold">{k}</dt><dd className="text-[13px] leading-relaxed opacity-70">{v}</dd></div>
        ))}
      </dl>
    </div>
  );

  const story = (
    <div className="border-s-2 ps-5" style={{ borderColor: RED }}>
      <h2 className="text-[clamp(1.6rem,5.5cqw,2.4rem)] leading-tight font-black">{t.storyTitle}</h2>
      <p className="mt-3 max-w-md text-sm leading-[1.9] opacity-75">{t.storyBody}</p>
      <p lang="ar" dir="rtl" style={{ fontFamily: "var(--font-noto-ar), system-ui, sans-serif" }} className="mt-4 text-lg font-bold opacity-25">{SLOGAN_AR}</p>
    </div>
  );

  return (
    <div key={replayKey} dir={rtl ? "rtl" : "ltr"} lang={lang} className="site-font po-root @container relative min-h-full w-full overflow-x-clip bg-[#f3f3f1] text-[#0d0d0d]">
      {/* top bar */}
      <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-5 py-5 @3xl:px-10">
        <div className="flex items-center gap-3">
          <span className="bg-[#b5121b] px-3 py-1.5 text-xs font-bold text-white">{t.tag}</span>
          <span className="hidden bg-white/85 px-2 py-1 text-xs @sm:inline">{t.first}</span>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-black.svg" alt="Capitres" className="h-3.5 w-auto" />
      </div>

      {/* ghost title */}
      <p aria-hidden dir="ltr" className="pointer-events-none absolute inset-x-0 top-20 overflow-hidden text-center text-[clamp(4rem,19cqw,19rem)] leading-none font-black tracking-tighter whitespace-nowrap text-black/[0.07] uppercase @3xl:top-16">
        IRAQ &apos;90 — V2
      </p>

      {/* DESKTOP: slideshow */}
      <section className="relative hidden h-[44rem] overflow-hidden @3xl:block" style={{ height: "max(44rem, 100dvh)" }}>
        <div className="absolute inset-0">
          {/* 1 hero */}
          <div className="absolute inset-0" style={vis(0)}>
            <Ph eager show={slide === 0} name="front" className="absolute bottom-0 end-[6%] h-[118%] w-auto max-w-none" style={{ transform: "translateY(10%)" }} />
            <Ph eager show={slide === 0} name="back" className="absolute bottom-0 end-[42%] h-[88%] w-auto max-w-none" style={{ transform: "translateY(18%)" }} />
            <Crop name="side" show={slide === 0} className="start-0 top-0 h-full w-[24%]" img="start-[-62%] top-[-38%] h-[190%] w-auto" />
            <div className="absolute bottom-40 end-10">
              <p className="text-[clamp(2.2rem,5cqw,4rem)] leading-none font-black text-black/25 uppercase" dir="ltr">IRAQ &apos;90 — V2</p>
              <p className="mt-2 text-base opacity-70">{t.heroSub}</p>
            </div>
          </div>
          {/* 2 story */}
          <div className="absolute inset-0" style={vis(1)}>
            <Ph eager show={slide === 1} name="model" className="absolute bottom-0 end-[22%] h-[80%] w-auto max-w-none" style={{ transform: "translateY(10%)" }} />
            <Ph eager show={slide === 1} name="back" className="absolute bottom-0 start-[-6%] h-[82%] w-auto max-w-none" style={{ transform: "translateY(14%)" }} />
            <Crop name="shoulder" show={slide === 1} className="end-0 top-0 h-full w-[36%]" img="end-[-10%] top-[-6%] h-[140%] w-auto" />
            <div className="absolute start-[27%] top-[28%] w-[24%] min-w-[19rem]">{story}</div>
          </div>
          {/* 3 details */}
          <div className="absolute inset-0" style={vis(2)}>
            <Crop name="chest" show={slide === 2} className="end-0 top-0 h-full w-[38%]" img="end-[-8%] top-[-4%] h-[130%] w-auto" />
            <Ph eager show={slide === 2} name="front" className="absolute start-[0%] bottom-0 h-[104%] w-auto max-w-none" style={{ transform: "translateY(8%)" }} />
            <div className="absolute start-[26%] top-[16%] w-[40%] min-w-[22rem]">{detailList}</div>
          </div>
          {/* 4 product */}
          <div className="absolute inset-0" style={vis(3)}>
            <Crop name="iraq" show={slide === 3} className="end-0 top-0 h-full w-[40%]" img="end-[-20%] top-[-5%] h-[125%] w-auto" />
            <Ph eager show={slide === 3} name="model" className="absolute bottom-0 end-[26%] h-[96%] w-auto max-w-none" style={{ transform: "translateY(10%)" }} />
            <div className="absolute start-[7%] top-[12%] w-[31%] min-w-[19rem]">{priceCard}</div>
          </div>
        </div>
        <div className="absolute start-10 bottom-10 z-20 flex gap-3" dir="ltr">
          <button type="button" aria-label="‹" onClick={() => go(rtl ? 1 : -1)} className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-white text-lg shadow-md">‹</button>
          <button type="button" aria-label="›" onClick={() => go(rtl ? -1 : 1)} className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-white text-lg shadow-md">›</button>
        </div>
      </section>

      {/* MOBILE: stacked */}
      <section className="relative pt-16 @3xl:hidden">
        <div className="relative mx-auto h-[30rem] overflow-hidden">
          <Ph eager name="front" className="absolute start-1/2 top-[-4%] h-[118%] w-auto max-w-none -translate-x-1/2 rtl:translate-x-1/2" />
        </div>
        <div className="px-5">
          <p className="text-4xl leading-none font-black text-black/70 uppercase" dir="ltr">IRAQ &apos;90 — V2</p>
          <p className="mt-2 text-sm opacity-70">{t.heroSub}</p>
        </div>
        <div className="mt-10 px-5">{story}</div>
        <div className="mx-auto mt-6 h-80 overflow-hidden"><Ph name="shoulder" className="mx-auto h-[130%] w-auto max-w-none" /></div>
        <div className="mt-8 px-5">{detailList}</div>
        <div className="mt-10 px-5">{priceCard}</div>
      </section>

      {/* close-ups */}
      <section className="relative px-5 pt-16 @3xl:px-10 @3xl:pt-24">
        <div className="flex items-end justify-between">
          <p className="text-[10px] tracking-[0.3em] opacity-50" dir="ltr">— {t.closeUp}</p>
          <h2 className="text-3xl font-black">{t.close}</h2>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-2 @3xl:grid-cols-4">
          {["iraq", "logo", "panel", "cuffs", "hem", "tag", "collar", "zip"].map((n) => (
            <div key={n} className="aspect-[3/4] overflow-hidden bg-white"><Ph name={n} className="h-full w-full object-cover" /></div>
          ))}
        </div>
      </section>

      {/* team sheet + size guide */}
      <section className="relative grid gap-12 px-5 pt-16 @3xl:grid-cols-[1.6fr_1fr] @3xl:gap-14 @3xl:px-10 @3xl:pt-24">
        <div>
          <p className="mb-3 text-[10px] tracking-[0.3em] opacity-50" dir="ltr">— {t.team}</p>
          <dl className="border-t border-black/15">
            {t.teamRows.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[5.5rem_1fr] gap-4 border-b border-black/15 py-4 @3xl:grid-cols-[8rem_1fr]">
                <dt className="font-bold">{k}</dt><dd className="text-sm leading-relaxed opacity-70">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <p className="mb-3 text-[10px] tracking-[0.3em] opacity-50" dir="ltr">— {t.guide}</p>
          <table className="w-full text-sm" dir="ltr">
            <thead><tr className="border-y border-black/15 text-black/50"><th className="py-2 text-start font-normal" />{["S", "M", "L", "XL"].map((x) => <th key={x} className="py-2 text-center font-normal">{x}</th>)}</tr></thead>
            <tbody>
              {t.guideRows.map(([k, vals]) => (
                <tr key={k} className="border-b border-black/15"><td className="py-3 pe-3 text-start font-medium" dir={rtl ? "rtl" : "ltr"}>{k}</td>{vals.map((v, i) => <td key={i} className="py-3 text-center tabular-nums">{v}</td>)}</tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs opacity-60">{t.guideNote}</p>
        </div>
      </section>

      {/* signature */}
      <section className="relative px-5 pt-20 pb-40 text-center @3xl:pt-28">
        <p lang="ar" dir="rtl" style={{ fontFamily: "var(--font-noto-ar), system-ui, sans-serif" }} className="text-3xl font-black @3xl:text-4xl">{SLOGAN_AR}</p>
        <p className="mt-3 text-xs opacity-55">{t.sloganSub}</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-black.svg" alt="Capitres" className="mx-auto mt-8 h-3.5 w-auto" />
      </section>

      {/* bottom bar */}
      <div role="timer" aria-live="off" className="sticky bottom-3 z-30 mx-3 mb-3 flex items-center gap-4 bg-[#111] px-5 py-3 text-white shadow-2xl @3xl:mx-10 @3xl:ms-auto @3xl:w-[36rem]" dir="ltr">
        <span className="hidden min-w-0 flex-1 truncate text-xs opacity-70 @3xl:block" dir={rtl ? "rtl" : "ltr"}>{t.colours}</span>
        <span className="hidden h-px w-24 bg-white/25 @3xl:block"><span className="block h-px bg-[#b5121b] transition-all duration-700" style={{ width: `${((slide + 1) / N) * 100}%` }} /></span>
        <span dir="ltr" className="hidden gap-1 text-xs tabular-nums opacity-60 @3xl:flex"><span>{pad(slide + 1)}</span><span>/</span><span>{pad(N)}</span></span>
        <span className="ms-auto text-xl leading-none font-black tabular-nums @3xl:ms-0">{over ? "00:00:00" : `${pad(h)}:${pad(m)}:${pad(s)}`}</span>
        <button type="button" disabled={over} onClick={() => setOpen(true)} className="h-10 cursor-pointer bg-[#b5121b] px-5 text-sm font-bold text-white transition-colors hover:bg-[#8f0e15] disabled:opacity-50">{t.reserveShort}</button>
      </div>
      {over && <p className="sticky bottom-20 z-30 mx-3 bg-[#7a1f1f] px-4 py-2 text-center text-xs font-semibold text-white @3xl:mx-10 @3xl:w-[36rem]">{t.ended}</p>}

      {/* order drawer */}
      {open && (
        <div className="fixed inset-0 z-[400] flex justify-end bg-black/50" role="dialog" aria-modal="true" aria-label={t.panelTitle} onClick={() => setOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} dir={rtl ? "rtl" : "ltr"} lang={lang} className="site-font h-full w-full overflow-y-auto bg-[#f3f3f1] p-6 pb-10 text-[#0d0d0d] @3xl:max-w-md">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-black">{t.panelTitle}</h2>
              <button type="button" aria-label={t.closeBtn} onClick={() => setOpen(false)} className="-me-2 flex h-10 w-10 cursor-pointer items-center justify-center text-2xl hover:opacity-60">×</button>
            </div>
            <p className="mb-5 text-sm font-bold" dir="ltr">{title}</p>
            <OrderPanel lang={lang} product={product} price={price} discount={discount} depositPct={deposit} maxQty={maxQty} who={who} skin={SKIN} title={title} orderCode={href ? code : undefined} initialSize={size} />
          </div>
        </div>
      )}
    </div>
  );
}
