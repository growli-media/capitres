"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import OrderPanel, { type Skin } from "./OrderPanel";
import Iraq90 from "./Iraq90";
import { IRAQ90_SESSION_SECONDS } from "./iraq90-config";
import type { OfferDesign, OfferLang, OfferProduct } from "./types";

const T: Record<OfferLang, Record<string, string>> = {
  en: {
    access: "Private access",
    prepared: "Prepared for",
    headline: "yours first.",
    body: "The next drop is not public yet. You are among the first to see it, and your price is already taken off.",
    yourPrice: "Your price",
    was: "Public price",
    off: "off, only for you",
    size: "Size",
    cta: "Reserve yours",
    expires: "Your private offer is held for",
    held: "Private offer held for",
    ended: "Time is up. Ask for a new link.",
    d: "days", h: "hrs", m: "min", s: "sec",
    note: "Pay securely with Wayl. Delivery across Iraq.",
    admit: "Admit one",
    stub: "Pre-order",
    valid: "Valid for",
    no: "Nº",
    iqd: "IQD",
    friend: "friend",
  },
  ar: {
    access: "وصول خاص",
    prepared: "مُعدّ لـ",
    headline: "لك أولاً.",
    body: "الإصدار القادم لم يُعرض للعامة بعد. أنت من أوائل من يراه، وسعرك محسوم مسبقاً.",
    yourPrice: "سعرك",
    was: "السعر العام",
    off: "خصم لك وحدك",
    size: "المقاس",
    cta: "احجز قطعتك",
    expires: "عرضك الخاص محجوز لمدة",
    held: "العرض الخاص محجوز لك لمدة",
    ended: "انتهى الوقت. اطلب رابطاً جديداً.",
    d: "يوم", h: "ساعة", m: "دقيقة", s: "ثانية",
    note: "ادفع بأمان عبر وايل. التوصيل داخل العراق.",
    admit: "تذكرة واحدة",
    stub: "طلب مسبق",
    valid: "صالحة لمدة",
    no: "رقم",
    iqd: "د.ع",
    friend: "صديقي",
  },
  ku: {
    access: "دەستپێگەیشتنی تایبەت",
    prepared: "ئامادەکراوە بۆ",
    headline: "یەکەم جار بۆ تۆ.",
    body: "دەرچوونی داهاتوو هێشتا بۆ گشتی نییە. تۆ لە یەکەمین کەسەکانیت کە دەیبینیت و نرخەکەت پێشتر کەمکراوەتەوە.",
    yourPrice: "نرخی تۆ",
    was: "نرخی گشتی",
    off: "کەمکردنەوە تەنها بۆ تۆ",
    size: "قەبارە",
    cta: "داوای بکە",
    expires: "پێشکەشکردنە تایبەتەکەت پارێزراوە بۆ",
    held: "پێشکەشکردنی تایبەت بۆت پارێزراوە بۆ",
    ended: "کات تەواو بوو. لینکێکی نوێ داوا بکە.",
    d: "ڕۆژ", h: "کات", m: "خولەک", s: "چرکە",
    note: "بە سەلامەتی لە ڕێگەی وایلەوە پارە بدە. گەیاندن لە سەرتاسەری عێراق.",
    admit: "یەک تکیت",
    stub: "پێش‌داواکاری",
    valid: "کاردەکات بۆ",
    no: "ژ",
    iqd: "د.ع",
    friend: "هاوڕێ",
  },
};

const fmt = (n: number) => n.toLocaleString("en-US");
const pad = (n: number) => String(n).padStart(2, "0");
/** Animation helper: keyframes live in globals.css (po-*). */
const anim = (name: string, delay = 0, dur = 900): CSSProperties => ({
  animation: `${name} ${dur}ms cubic-bezier(.2,.7,.2,1) ${delay}ms both`,
});

/** Length of one private session. */
const SESSION_SECONDS = 60 * 60;

/** Seconds left of the one-hour session. On a real customer link (`persist`) the deadline is saved in the browser, so a
 * refresh keeps counting instead of starting over. In the admin preview it restarts every time you press Replay. */
function useSessionTimer(resetKey: number, seconds: number = SESSION_SECONDS, fixedLeft?: number) {
  const [left, setLeft] = useState(fixedLeft ?? seconds);
  useEffect(() => {
    // A real link brings the seconds left from the server (counted from the first time the link was opened); the admin
    // preview just counts down from the full length and restarts on Replay.
    const deadline = Date.now() + (fixedLeft ?? seconds) * 1000;
    const tick = () => setLeft(Math.max(0, Math.round((deadline - Date.now()) / 1000)));
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => { clearTimeout(first); clearInterval(id); };
  }, [resetKey, seconds, fixedLeft]);
  return left;
}

/** Bar colours for each look, so the timer belongs to the page it sits on. */
const BAR_THEME: Record<OfferDesign, { bg: string; fg: string; accent: string }> = {
  classic: { bg: "#0a0a0a", fg: "#f4f3ef", accent: "#f4f3ef" },
  noir: { bg: "#000000", fg: "#ffffff", accent: "#ffffff" },
  atelier: { bg: "#1b1713", fg: "#ece6dc", accent: "#d8b98a" },
  matchday: { bg: "#12202b", fg: "#ffffff", accent: "#8FC7EF" },
  stadium: { bg: "#050c13", fg: "#ffffff", accent: "#8FC7EF" },
  poster: { bg: "#0B1620", fg: "#ffffff", accent: "#8FC7EF" },
  pitch: { bg: "#062217", fg: "#f3f0e0", accent: "#c9e86b" },
  gazette: { bg: "#1a1a1a", fg: "#efe9db", accent: "#efe9db" },
  vault: { bg: "#0a0a0a", fg: "#f3ead6", accent: "#c8a45c" },
  iraq90: { bg: "#111111", fg: "#ffffff", accent: "#b5121b" },
  iraq90swipe: { bg: "#111111", fg: "#ffffff", accent: "#b5121b" },
};

function ClockIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" />
      <path d="M12 6.8V12l3.4 2.1" />
    </svg>
  );
}

const INTRO_T: Record<OfferLang, { welcome: (who: string) => string; held: (title: string, d: string) => string; one: string; two: string }> = {
  en: { welcome: (w) => `Welcome, ${w}`, held: (t, d) => `${t} is held for you for ${d}.`, one: "1 hour", two: "2 hours" },
  ar: { welcome: (w) => `أهلاً ${w}`, held: (t, d) => `${t} محجوزة لك لمدة ${d}.`, one: "ساعة واحدة", two: "ساعتين" },
  ku: { welcome: (w) => `بەخێربێیت ${w}`, held: (t, d) => `${t} بۆ تۆ پارێزراوە بۆ ماوەی ${d}.`, one: "یەک کاتژمێر", two: "دوو کاتژمێر" },
};

/** A short black welcome (under two seconds): the logo, a clock and the name, then the clock and the time fly up into the
 * timer bar at the top of the page. */
function Intro({ lang, who, title, hours, left, accent, onDone }: { lang: OfferLang; who: string; title: string; hours: 1 | 2; left: number; accent: string; onDone: () => void }) {
  const clock = useRef<HTMLDivElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const t = INTRO_T[lang];
  useEffect(() => {
    const c = clock.current, v = veil.current, f = root.current;
    if (!c || !v || !f) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { onDone(); return; }
    const fly = window.setTimeout(() => {
      const target = document.querySelector<HTMLElement>("[data-timer-target]");
      const a = c.getBoundingClientRect();
      if (target) {
        const b = target.getBoundingClientRect();
        c.style.transition = "transform 560ms cubic-bezier(.65,0,.25,1), color 560ms ease";
        c.style.transform = `translate3d(${b.left + b.width / 2 - (a.left + a.width / 2)}px, ${b.top + b.height / 2 - (a.top + a.height / 2)}px, 0) scale(${b.height / a.height})`;
        c.style.color = accent;
      }
      f.querySelectorAll<HTMLElement>("[data-fade]").forEach((n) => { n.style.animation = "none"; n.style.transition = "opacity 260ms ease"; n.style.opacity = "1"; void n.offsetWidth; n.style.opacity = "0"; });
      v.style.transition = "opacity 520ms ease 60ms";
      v.style.opacity = "0";
      v.style.pointerEvents = "none";
    }, 1050);
    const end = window.setTimeout(onDone, 1700);
    return () => { window.clearTimeout(fly); window.clearTimeout(end); };
  }, [accent, onDone]);
  const h = Math.floor(left / 3600), m = Math.floor((left % 3600) / 60), s = left % 60;
  return (
    <div ref={root} className="fixed inset-0 z-[700]" aria-live="polite">
      <div ref={veil} className="absolute inset-0 bg-black" />
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-8 text-center text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img data-fade src="/brand/logo-white.svg" alt="Capitres" className="h-6 w-auto" style={anim("po-rise", 0, 520)} />
        <div className="mt-12" style={anim("po-fade", 140, 420)}>
          <div ref={clock} dir="ltr" className="flex origin-center items-center gap-[0.22em] text-[clamp(2.5rem,14vw,6rem)] leading-none font-black tabular-nums tracking-tight will-change-transform">
            <ClockIcon className="h-[1em] w-[1em]" />
            <span>{pad(h)}:{pad(m)}:{pad(s)}</span>
          </div>
        </div>
        <div data-fade className="mt-10 flex flex-col items-center" style={anim("po-rise", 320, 520)}>
          <p className="text-2xl font-black tracking-tight">{t.welcome(who)}</p>
          <p className="mt-3 max-w-xs text-base leading-relaxed opacity-70">{t.held(title, hours === 1 ? t.one : t.two)}</p>
        </div>
      </div>
    </div>
  );
}

function TimerBar({ design, left, label, ended, top }: { design: OfferDesign; left: number; label: string; ended: string; top: number }) {
  const th = BAR_THEME[design];
  const h = Math.floor(left / 3600), m = Math.floor((left % 3600) / 60), s = left % 60;
  const urgent = left > 0 && left <= 600;
  const over = left === 0;
  return (
    <div
      role="timer"
      aria-live="off"
      data-top-timer
      className="sticky z-30 flex shrink-0 items-center justify-center gap-3 px-4 py-2.5"
      style={{ top, background: over ? "#7a1f1f" : th.bg, color: th.fg, borderBottom: `1px solid ${th.accent}33` }}
    >
      {over ? (
        <span className="text-xs font-semibold tracking-wide">{ended}</span>
      ) : (
        <>
          <span className="text-[10px] font-semibold tracking-[0.2em] uppercase opacity-70">{label}</span>
          <span data-timer-target dir="ltr" className={`flex items-center gap-2 py-0.5 text-lg leading-[1.35] font-bold tracking-normal ${urgent ? "animate-pulse" : ""}`} style={{ color: urgent ? "#ff8a7a" : th.accent, fontFamily: "var(--font-schrifted), system-ui, sans-serif", fontVariantNumeric: "normal" }}>
            <ClockIcon className="h-[1em] w-[1em]" />
            <span>{pad(h)}:{pad(m)}:{pad(s)}</span>
          </span>
        </>
      )}
    </div>
  );
}

const accessNo = (code: string) => {
  let n = 0;
  for (const ch of code) n = (n * 31 + ch.charCodeAt(0)) % 900;
  return pad(n + 100).padStart(4, "0");
};

/** Barcode bars derived from the code, so each link looks different. */
function Barcode({ code, tone, delay }: { code: string; tone: string; delay: number }) {
  const bars = useMemo(() => {
    const out: number[] = [];
    for (let i = 0; i < 26; i++) out.push(1 + ((code.charCodeAt(i % code.length) + i * 7) % 4));
    return out;
  }, [code]);
  return (
    <div className="flex h-12 shrink-0 items-end gap-[2px]" aria-hidden="true">
      {bars.map((w, i) => (
        <span key={i} className={`block h-full origin-bottom ${tone}`} style={{ width: w, ...anim("po-bar", delay + i * 14, 500) }} />
      ))}
    </div>
  );
}

function Offer({
  design,
  product,
  name,
  discount,
  code = "PREVIEW0000",
  lang = "en",
  href,
  replayKey = 0,
  deposit = 30,
  maxQty = 3,
  timeLeft,
}: {
  design: OfferDesign;
  product: OfferProduct;
  name: string;
  discount: number;
  code?: string;
  lang?: OfferLang;
  /** Where "Reserve" goes (a plain path, so it can come from a server page); the preview passes nothing. */
  href?: string;
  /** Change to replay the entrance animation. */
  replayKey?: number;
  /** Deposit as a percent of the total (0 = pay everything on delivery). */
  deposit?: number;
  /** Most pieces one person can order. */
  maxQty?: number;
  /** Seconds left of the one-hour session (shown in the page's own clock). */
  timeLeft: number;
}) {
  const t = T[lang];
  const rtl = lang !== "en";
  const [size, setSize] = useState<string | null>(null);
  const cd = { h: Math.floor(timeLeft / 3600), m: Math.floor((timeLeft % 3600) / 60), s: timeLeft % 60 };
  const who = name.trim() || t.friend;
  const price = Math.max(0, product.price - discount);
  const title = product.title[lang] || product.title.en;
  const no = accessNo(code);
  const go = href ? `${href}${size ? `?size=${encodeURIComponent(size)}` : ""}` : "#";

  const sizes = (cls: (on: boolean) => string) =>
    product.sizes.length > 0 && (
      <div>
        <p className="mb-2 text-[11px] font-semibold tracking-[0.22em] uppercase opacity-60">{t.size}</p>
        <div className="flex flex-wrap gap-2">
          {product.sizes.map((s) => (
            <button key={s} type="button" onClick={() => setSize(s === size ? null : s)} aria-pressed={size === s} className={cls(size === s)}>
              {s}
            </button>
          ))}
        </div>
      </div>
    );

  const clock = (cls: string) => (
    <div className={cls} dir="ltr">
      {([["h", cd.h], ["m", cd.m], ["s", cd.s]] as const).map(([k, v]) => (
        <div key={k} className="text-center">
          <p className="text-2xl leading-none font-bold tabular-nums @3xl:text-3xl">{pad(v)}</p>
          <p className="mt-1 text-[10px] tracking-[0.18em] uppercase opacity-55">{t[k]}</p>
        </div>
      ))}
    </div>
  );

  const photo = product.image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={product.image} alt={title} className="h-full w-full object-cover object-top" />
  ) : (
    <div className="h-full w-full bg-gradient-to-br from-[#2A4A61] to-[#1B3445]" />
  );

  const priceBlock = (strong: string, muted: string) => (
    <div>
      <p className={`text-[11px] font-semibold tracking-[0.22em] uppercase opacity-60`}>{t.yourPrice}</p>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-3">
        <span className={`text-4xl font-black tracking-tight tabular-nums ${strong}`}>{fmt(price)} <span className="text-lg font-bold">{t.iqd}</span></span>
        <span className={`text-sm tabular-nums line-through ${muted}`}>{fmt(product.price)}</span>
      </p>
      <p className="mt-1 text-xs opacity-65">{fmt(discount)} {t.iqd} {t.off}</p>
    </div>
  );

  const order = (skin: Skin) => (
    <OrderPanel lang={lang} product={product} price={price} discount={discount} depositPct={deposit} maxQty={maxQty} who={who === t.friend ? "friend" : who} skin={skin} title={title} orderCode={href ? code : undefined} />
  );

  if (design === "iraq90" || design === "iraq90swipe")
    return <Iraq90 swipe={design === "iraq90swipe"} lang={lang} product={product} price={price} discount={discount} deposit={deposit} maxQty={maxQty} who={who === t.friend ? "friend" : who} code={code} href={href} timeLeft={timeLeft} replayKey={replayKey} />;

  /* ----------------------------- CLASSIC ---------------------------- */
  if (design === "classic") {
    const skin: Skin = {
      label: "text-[#0a0a0a]/55",
      rule: "border-[#0a0a0a]/12",
      chip: (on) => `flex h-9 min-w-10 cursor-pointer items-center justify-center border px-2.5 text-xs font-semibold transition-colors ${on ? "border-[#0a0a0a] bg-[#0a0a0a] text-[#f4f3ef]" : "border-[#b7b5ac] hover:border-[#0a0a0a]"}`,
      step: "flex h-10 w-10 cursor-pointer items-center justify-center border border-[#b7b5ac] text-lg transition-colors hover:border-[#0a0a0a]",
      input: "h-11 w-full border border-[#b7b5ac] bg-white px-3 text-sm outline-none focus:border-[#0a0a0a]",
      primary: "flex h-12 w-full cursor-pointer items-center justify-center bg-[#0a0a0a] text-[13px] font-semibold tracking-[0.14em] text-[#f4f3ef] uppercase transition-colors hover:bg-[#2a2926]",
      ghost: "flex h-10 w-full cursor-pointer items-center justify-center text-xs font-semibold tracking-[0.14em] uppercase opacity-60 hover:opacity-100",
      panel: "border border-[#0a0a0a]/12 bg-white/60",
      note: "bg-[#eceae4]",
      strong: "text-[#0a0a0a]",
    };
    return (
      <div key={replayKey} dir={rtl ? "rtl" : "ltr"} lang={lang} className="site-font po-root @container relative min-h-full w-full bg-[#f4f3ef] text-[#0a0a0a]">
        <div className="flex items-center justify-between border-b border-[#0a0a0a]/10 px-5 py-4 @3xl:px-10" style={anim("po-fade", 0, 700)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-black.svg" alt="Capitres" className="h-3.5 w-auto shrink-0" />
          <span className="ms-3 text-end text-[10px] leading-4 font-semibold tracking-[0.2em] uppercase opacity-60">{t.access} · {t.no} {no}</span>
        </div>
        <div className="grid @3xl:grid-cols-[1.05fr_1fr]">
          <div className="bg-[#eceae4] @3xl:sticky @3xl:top-0 @3xl:h-dvh" style={anim("po-fade", 100, 900)}>
            <div className="aspect-[4/5] w-full overflow-hidden @3xl:aspect-auto @3xl:h-full">{photo}</div>
          </div>
          <div className="space-y-6 px-5 py-8 @3xl:px-12 @3xl:py-12">
            <div style={anim("po-rise", 250, 800)}>
              <p className="text-[11px] font-semibold tracking-[0.22em] uppercase opacity-55">{t.prepared} {who}</p>
              <h1 className="mt-3 text-[clamp(1.9rem,8.5cqw,3.1rem)] leading-[0.95] font-extrabold tracking-[-0.03em] uppercase">{title}</h1>
              <p className="mt-3 flex flex-wrap items-baseline gap-x-3"><span className="text-2xl font-bold tabular-nums">{fmt(price)} {t.iqd}</span><s className="text-base tabular-nums opacity-50">{fmt(product.price)}</s></p>
              <p className="mt-4 max-w-md text-[15px] leading-relaxed opacity-70">{t.body}</p>
            </div>
            <div className="border-t border-[#0a0a0a]/12 pt-6" style={anim("po-rise", 400, 800)}>{order(skin)}</div>
            <div className="border-t border-[#0a0a0a]/12 pt-5" style={anim("po-rise", 550, 800)}><p className="mb-2 text-[11px] font-semibold tracking-[0.22em] uppercase opacity-55">{t.expires}</p>{clock("flex gap-6")}</div>
          </div>
        </div>
      </div>
    );
  }

  /* ----------------------------- STADIUM ---------------------------- */
  if (design === "stadium") {
    const skin: Skin = {
      label: "text-white/60",
      rule: "border-white/12",
      chip: (on) => `flex h-9 min-w-10 cursor-pointer items-center justify-center rounded-lg border px-2.5 text-xs font-semibold transition-colors ${on ? "border-[#8FC7EF] bg-[#8FC7EF] text-[#0B1620]" : "border-white/25 text-white/85 hover:border-white/60"}`,
      step: "flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-white/25 text-lg transition-colors hover:border-white/60",
      input: "h-11 w-full rounded-lg border border-white/20 bg-white/8 px-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-[#8FC7EF]",
      primary: "flex h-12 w-full cursor-pointer items-center justify-center rounded-xl bg-[#8FC7EF] text-[13px] font-bold tracking-[0.16em] text-[#0B1620] uppercase transition-transform hover:scale-[1.01]",
      ghost: "flex h-10 w-full cursor-pointer items-center justify-center text-xs font-semibold tracking-[0.14em] text-white/60 uppercase hover:text-white",
      panel: "rounded-xl border border-white/12 bg-white/6",
      note: "rounded-xl bg-[#8FC7EF]/10 ring-1 ring-[#8FC7EF]/25",
      strong: "text-[#8FC7EF]",
    };
    return (
      <div key={replayKey} dir={rtl ? "rtl" : "ltr"} lang={lang} className="site-font po-root @container relative min-h-full w-full overflow-hidden bg-[#050c13] text-white">
        <div className="absolute inset-0 scale-125 opacity-30 blur-2xl" style={anim("po-fade", 0, 1600)}>{photo}</div>
        <div className="absolute inset-0 bg-gradient-to-b from-[#050c13]/60 via-[#050c13]/80 to-[#050c13]" />
        <div className="relative z-10 flex min-h-full items-center justify-center px-4 py-10 @3xl:py-16">
          <div className="w-full max-w-[520px] overflow-hidden rounded-[28px] border border-white/15 bg-[#0B1620]/65 shadow-[0_40px_90px_rgba(0,0,0,0.6)] backdrop-blur-xl" style={anim("po-rise", 200, 1100)}>
            <div className="relative aspect-[4/5] overflow-hidden">
              <div className="absolute inset-0" style={anim("po-ken", 400, 3200)}>{photo}</div>
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B1620] via-transparent to-transparent" />
              <div className="absolute inset-x-5 top-4 flex items-center justify-between">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/logo-white.svg" alt="Capitres" className="h-3.5 w-auto" />
                <span className="rounded-full bg-black/45 px-3 py-1 text-[10px] font-semibold tracking-[0.2em] uppercase backdrop-blur">{t.no} {no}</span>
              </div>
            </div>
            <div className="space-y-6 px-6 pt-2 pb-7">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.24em] text-[#8FC7EF] uppercase">{t.prepared} {who}</p>
                <h1 className="mt-2 text-3xl leading-[1] font-black tracking-[-0.02em] uppercase">{title}</h1>
                <p className="mt-3 text-sm leading-relaxed text-white/65">{t.body}</p>
              </div>
              {order(skin)}
              <div className="border-t border-white/12 pt-5"><p className="mb-2 text-[11px] tracking-[0.22em] uppercase opacity-55">{t.expires}</p>{clock("flex gap-5")}</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ------------------------------ POSTER ---------------------------- */
  if (design === "poster") {
    const skin: Skin = {
      label: "text-[#0B1620]/55",
      rule: "border-[#0B1620]/12",
      chip: (on) => `flex h-9 min-w-10 cursor-pointer items-center justify-center rounded-full border-2 px-3 text-xs font-bold transition-colors ${on ? "border-[#0B1620] bg-[#0B1620] text-[#8FC7EF]" : "border-[#0B1620]/25 hover:border-[#0B1620]"}`,
      step: "flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border-2 border-[#0B1620]/25 text-lg font-bold transition-colors hover:border-[#0B1620]",
      input: "h-11 w-full rounded-xl border-2 border-[#0B1620]/15 bg-white px-3 text-sm outline-none focus:border-[#0B1620]",
      primary: "flex h-13 w-full cursor-pointer items-center justify-center rounded-full bg-[#0B1620] text-[13px] font-black tracking-[0.18em] text-[#8FC7EF] uppercase transition-transform hover:scale-[1.015]",
      ghost: "flex h-10 w-full cursor-pointer items-center justify-center text-xs font-bold tracking-[0.14em] uppercase opacity-60 hover:opacity-100",
      panel: "rounded-2xl bg-[#f4f9fd] ring-1 ring-[#0B1620]/10",
      note: "rounded-2xl bg-[#dcecf8]",
      strong: "text-[#0B1620]",
    };
    return (
      <div key={replayKey} dir={rtl ? "rtl" : "ltr"} lang={lang} className="site-font po-root @container relative min-h-full w-full overflow-hidden bg-[#8FC7EF] text-[#0B1620]">
        <p aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-16 overflow-hidden text-center text-[clamp(4rem,26cqw,13rem)] leading-[1] font-black tracking-[-0.05em] whitespace-nowrap uppercase text-[#0B1620]/[0.07] select-none" style={anim("po-fade", 200, 1400)}>{who}</p>
        <div className="relative z-10 mx-auto max-w-[1000px] px-5 pt-6 pb-12 @3xl:px-10 @3xl:pt-10">
          <div className="flex items-center justify-between" style={anim("po-fade", 100, 700)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-black.svg" alt="Capitres" className="h-3.5 w-auto" />
            <span className="rounded-full border-2 border-[#0B1620] px-3 py-1 text-[10px] font-black tracking-[0.2em] uppercase">{t.access} · {no}</span>
          </div>
          <div className="mt-8 grid gap-8 @3xl:grid-cols-[1fr_1fr] @3xl:items-start">
            <div>
              <div className="mx-auto w-[82%] max-w-[420px] -rotate-2 rounded-sm bg-white p-3 pb-12 shadow-[0_24px_50px_rgba(11,22,32,0.35)]" style={anim("po-ticket", 250, 1200)}>
                <div className="aspect-[4/5] overflow-hidden bg-[#d9d4c8]">{photo}</div>
                <p className="mt-3 truncate text-center text-sm font-black tracking-wide uppercase">{title}</p>
              </div>
              <p className="mt-8 text-center text-xl leading-tight font-black @3xl:text-start" style={anim("po-rise", 900, 800)}>
                <span className="block text-[11px] tracking-[0.22em] uppercase opacity-60">{t.prepared}</span>{who}, {t.headline}
              </p>
              <p className="mt-2 text-center text-sm leading-relaxed opacity-70 @3xl:text-start" style={anim("po-rise", 1000, 800)}>{t.body}</p>
            </div>
            <div className="space-y-6 rounded-[28px] bg-white p-6 shadow-[0_24px_60px_rgba(11,22,32,0.25)]" style={anim("po-rise", 600, 1000)}>
              {order(skin)}
              <div className="border-t border-[#0B1620]/10 pt-5"><p className="mb-2 text-[11px] font-bold tracking-[0.22em] uppercase opacity-55">{t.expires}</p>{clock("flex gap-5")}</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ------------------------------ PITCH ----------------------------- */
  if (design === "pitch") {
    const skin: Skin = {
      label: "text-white/60",
      rule: "border-white/15",
      chip: (on) => `flex h-9 min-w-10 cursor-pointer items-center justify-center border-2 px-2.5 text-xs font-bold transition-colors ${on ? "border-[#f4f3ef] bg-[#f4f3ef] text-[#0b3d2a]" : "border-white/35 text-white/90 hover:border-white"}`,
      step: "flex h-10 w-10 cursor-pointer items-center justify-center border-2 border-white/35 text-lg transition-colors hover:border-white",
      input: "h-11 w-full border-2 border-white/25 bg-black/15 px-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-white",
      primary: "flex h-12 w-full cursor-pointer items-center justify-center bg-[#f4f3ef] text-[13px] font-black tracking-[0.16em] text-[#0b3d2a] uppercase transition-colors hover:bg-white",
      ghost: "flex h-10 w-full cursor-pointer items-center justify-center text-xs font-bold tracking-[0.14em] text-white/65 uppercase hover:text-white",
      panel: "border-2 border-white/20 bg-black/15",
      note: "border-s-4 border-white/70 bg-white/8",
      strong: "text-[#f4f3ef]",
    };
    return (
      <div key={replayKey} dir={rtl ? "rtl" : "ltr"} lang={lang} className="site-font po-root @container relative min-h-full w-full overflow-hidden bg-[#0b3d2a] text-white">
        {/* Solid header: the logo and the access tag sit above the pitch, never on its lines. */}
        <div className="relative z-20 border-b-2 border-white/25 bg-[#06281b]">
          <div className="mx-auto flex max-w-[960px] items-center justify-between px-5 py-4 @3xl:px-10" style={anim("po-fade", 100, 700)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-white.svg" alt="Capitres" className="h-3.5 w-auto" />
            <span className="border-2 border-white/60 px-3 py-1 text-[10px] font-black tracking-[0.2em] uppercase">{t.access} · {t.no} {no}</span>
          </div>
        </div>
        {/* The pitch: mown stripes, floodlight glow and chalk markings, below the header. */}
        <div className="relative">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: "repeating-linear-gradient(180deg,#0e4d35 0 76px,#0b3d2a 76px 152px)" }} />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse 65% 38% at 12% 0%,rgba(255,255,255,.2),transparent 70%),radial-gradient(ellipse 65% 38% at 88% 0%,rgba(255,255,255,.14),transparent 70%),linear-gradient(180deg,transparent 60%,rgba(0,0,0,.28))" }} />
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.2]" preserveAspectRatio="xMidYMin slice" viewBox="0 0 400 800" fill="none" stroke="#fff" strokeWidth="2">
            <rect x="20" y="20" width="360" height="760" />
            <line x1="20" y1="400" x2="380" y2="400" />
            <circle cx="200" cy="400" r="70" />
            <circle cx="200" cy="400" r="3" fill="#fff" />
            <rect x="110" y="20" width="180" height="90" />
            <rect x="150" y="20" width="100" height="36" />
            <rect x="110" y="690" width="180" height="90" />
            <rect x="150" y="744" width="100" height="36" />
            <path d="M20 40 A20 20 0 0 0 40 20 M380 40 A20 20 0 0 1 360 20 M20 760 A20 20 0 0 1 40 780 M380 760 A20 20 0 0 0 360 780" />
          </svg>
          <div className="relative z-10 mx-auto max-w-[960px] px-5 pt-10 pb-8 @3xl:px-10 @3xl:pt-14 @3xl:pb-12">
          <div className="grid gap-8 @3xl:grid-cols-[1fr_1fr] @3xl:items-start">
            <div>
              <div className="relative mx-auto aspect-[4/5] w-full max-w-[400px]" style={anim("po-iris", 250, 1300)}>
                <div className="absolute inset-0 overflow-hidden border-2 border-white/80 shadow-[0_18px_40px_-12px_rgba(0,0,0,.55)]">{photo}</div>
                <div aria-hidden="true" className="pointer-events-none absolute inset-2 border border-white/35" />
                <div className="absolute -start-3 -bottom-3 bg-[#f4f3ef] px-4 py-2 text-[11px] font-black tracking-[0.18em] text-[#0b3d2a] uppercase">{t.prepared} {who}</div>
              </div>
              <h1 className="mt-9 text-[clamp(2rem,9cqw,3.4rem)] leading-[0.95] font-black tracking-[-0.03em] uppercase" style={anim("po-rise", 800, 900)}>{title}</h1>
              <div className="mt-4 h-1 w-24 origin-left rounded-full bg-[#f4f3ef]" style={anim("po-line", 1000, 800)} />
              <p className="mt-4 max-w-md text-sm leading-relaxed text-white/70" style={anim("po-rise", 950, 800)}>{t.body}</p>
            </div>
            <div className="space-y-6 border-2 border-white/25 bg-[#0b3d2a]/80 p-6 backdrop-blur-sm" style={anim("po-rise", 600, 1000)}>
              {order(skin)}
              <div className="border-t border-white/15 pt-5"><p className="mb-2 text-[11px] tracking-[0.22em] uppercase opacity-60">{t.expires}</p>{clock("flex gap-5")}</div>
            </div>
          </div>
          </div>
        </div>
      </div>
    );
  }

  /* ----------------------------- GAZETTE ---------------------------- */
  if (design === "gazette") {
    const skin: Skin = {
      label: "text-[#1a1a1a]/60",
      rule: "border-[#1a1a1a]/25",
      chip: (on) => `flex h-9 min-w-10 cursor-pointer items-center justify-center border border-[#1a1a1a] px-2.5 text-xs font-bold transition-colors ${on ? "bg-[#1a1a1a] text-[#efe9db]" : "hover:bg-[#1a1a1a]/10"}`,
      step: "flex h-10 w-10 cursor-pointer items-center justify-center border border-[#1a1a1a] text-lg transition-colors hover:bg-[#1a1a1a]/10",
      input: "h-11 w-full border border-[#1a1a1a] bg-transparent px-3 text-sm outline-none focus:bg-white/50",
      primary: "flex h-12 w-full cursor-pointer items-center justify-center bg-[#1a1a1a] text-[13px] font-bold tracking-[0.18em] text-[#efe9db] uppercase transition-colors hover:bg-black",
      ghost: "flex h-10 w-full cursor-pointer items-center justify-center text-xs font-bold tracking-[0.14em] uppercase opacity-60 hover:opacity-100",
      panel: "border border-[#1a1a1a]",
      note: "border border-dashed border-[#1a1a1a]",
      strong: "text-[#1a1a1a]",
    };
    return (
      <div key={replayKey} dir={rtl ? "rtl" : "ltr"} lang={lang} className="site-font po-root @container relative min-h-full w-full bg-[#efe9db] text-[#1a1a1a]">
        <div className="mx-auto max-w-[980px] px-5 pt-6 pb-12 @3xl:px-10">
          <div className="border-y-4 border-double border-[#1a1a1a] py-3 text-center" style={anim("po-fade", 0, 800)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-black.svg" alt="Capitres" className="mx-auto h-5 w-auto" />
          </div>
          <div className="flex items-center justify-between border-b border-[#1a1a1a] py-2 text-[10px] font-bold tracking-[0.2em] uppercase" style={anim("po-fade", 150, 800)}>
            <span>{t.access}</span><span>{t.no} {no}</span>
          </div>
          <h1 className="mt-6 text-[clamp(2.4rem,11cqw,5.2rem)] leading-[0.9] font-black tracking-[-0.04em] uppercase" style={anim("po-rise", 300, 1000)}>{who},<br />{t.headline}</h1>
          <div className="mt-6 grid gap-8 border-t-4 border-[#1a1a1a] pt-6 @3xl:grid-cols-[1fr_1fr]">
            <div style={anim("po-rise", 600, 900)}>
              <div className="aspect-[4/5] overflow-hidden bg-[#cfc8b6] grayscale contrast-125 [&_img]:mix-blend-multiply">{photo}</div>
              <p className="mt-2 border-b border-[#1a1a1a] pb-2 text-[11px] font-bold tracking-wide uppercase">{title}</p>
              <p className="mt-3 text-[15px] leading-relaxed opacity-80">{t.body}</p>
            </div>
            <div className="space-y-6" style={anim("po-rise", 800, 900)}>
              {order(skin)}
              <div className="border-t border-[#1a1a1a] pt-5"><p className="mb-2 text-[11px] font-bold tracking-[0.22em] uppercase opacity-60">{t.expires}</p>{clock("flex gap-6")}</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ------------------------------ VAULT ----------------------------- */
  if (design === "vault") {
    const gold = "#c8a45c";
    const skin: Skin = {
      label: "text-[#c8a45c]/80",
      rule: "border-[#c8a45c]/25",
      chip: (on) => `flex h-9 min-w-10 cursor-pointer items-center justify-center border px-2.5 text-xs font-semibold transition-colors ${on ? "border-[#c8a45c] bg-[#c8a45c] text-black" : "border-[#c8a45c]/40 text-[#e9dcc0] hover:border-[#c8a45c]"}`,
      step: "flex h-10 w-10 cursor-pointer items-center justify-center border border-[#c8a45c]/40 text-lg text-[#e9dcc0] transition-colors hover:border-[#c8a45c]",
      input: "h-11 w-full border border-[#c8a45c]/35 bg-transparent px-3 text-sm text-[#f3ead6] outline-none placeholder:text-white/30 focus:border-[#c8a45c]",
      primary: "flex h-12 w-full cursor-pointer items-center justify-center bg-[#c8a45c] text-[13px] font-bold tracking-[0.2em] text-black uppercase transition-colors hover:bg-[#d8b878]",
      ghost: "flex h-10 w-full cursor-pointer items-center justify-center text-xs font-semibold tracking-[0.14em] text-[#c8a45c]/80 uppercase hover:text-[#c8a45c]",
      panel: "border border-[#c8a45c]/25",
      note: "bg-[#c8a45c]/8 ring-1 ring-[#c8a45c]/20",
      strong: "text-[#e9c97f]",
    };
    return (
      <div key={replayKey} dir={rtl ? "rtl" : "ltr"} lang={lang} className="site-font po-root @container relative min-h-full w-full overflow-hidden bg-[#0a0a0a] text-[#f3ead6]">
        <div className="pointer-events-none absolute inset-3 border @3xl:inset-6" style={{ borderColor: `${gold}66`, ...anim("po-fade", 100, 1400) }} />
        <div className="pointer-events-none absolute inset-5 border @3xl:inset-8" style={{ borderColor: `${gold}22`, ...anim("po-fade", 300, 1400) }} />
        <div className="relative z-10 mx-auto max-w-[520px] px-9 py-14 text-center @3xl:py-20">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-white.svg" alt="Capitres" className="mx-auto h-4 w-auto" style={anim("po-wordmark", 300, 1400)} />
          <p className="mt-6 text-[11px] tracking-[0.4em] uppercase" style={{ color: gold, ...anim("po-fade", 700, 900) }}>{t.access}</p>
          <p className="mt-2 text-6xl leading-none font-extralight tracking-[-0.04em] tabular-nums" style={{ color: gold, ...anim("po-rise", 800, 1100) }}>{no}</p>
          <div className="mx-auto mt-8 aspect-[4/5] w-[70%] overflow-hidden border p-1.5" style={{ borderColor: `${gold}88`, ...anim("po-iris", 1000, 1400) }}><div className="h-full w-full overflow-hidden">{photo}</div></div>
          <p className="mt-8 text-[11px] tracking-[0.3em] uppercase opacity-60" style={anim("po-rise", 1700, 800)}>{t.prepared}</p>
          <h1 className="mt-2 text-3xl leading-[1.05] font-light tracking-[0.02em]" style={anim("po-rise", 1800, 900)}>{who}</h1>
          <p className="mt-1 text-sm opacity-70" style={anim("po-rise", 1900, 900)}>{t.headline}</p>
          <p className="mt-5 text-sm leading-relaxed opacity-65" style={anim("po-rise", 2000, 900)}>{t.body}</p>
          <div className="mx-auto my-8 h-px w-16" style={{ background: gold }} />
          <p className="mb-6 text-lg font-semibold tracking-wide">{title}</p>
          <div className="text-start" style={anim("po-rise", 2200, 900)}>{order(skin)}</div>
          <div className="mt-8 border-t pt-5" style={{ borderColor: `${gold}33` }}><p className="mb-3 text-[11px] tracking-[0.3em] uppercase" style={{ color: gold }}>{t.expires}</p>{clock("flex justify-center gap-6")}</div>
        </div>
      </div>
    );
  }

  /* ------------------------------ NOIR ------------------------------ */
  if (design === "noir")
    return (
      <div key={replayKey} dir={rtl ? "rtl" : "ltr"} lang={lang} className="site-font po-root @container relative min-h-full w-full overflow-hidden bg-[#0a0a0a] text-white">
        <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-black" style={{ animation: "po-curtain 2300ms ease 0ms both" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-white.svg" alt="" className="h-5 w-auto" style={{ animation: "po-wordmark 1500ms cubic-bezier(.2,.7,.2,1) 150ms both" }} />
        </div>
        <div className="grid min-h-full @3xl:grid-cols-2">
          <div className="relative h-[118cqw] overflow-hidden @3xl:h-auto">
            <div className="absolute inset-0" style={anim("po-ken", 1700, 3200)}>{photo}</div>
            <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-transparent to-transparent @3xl:bg-gradient-to-r @3xl:from-transparent @3xl:to-[#0a0a0a]" />
          </div>
          <div className="relative z-10 flex flex-col justify-center gap-7 px-7 pt-6 pb-10 @3xl:px-14 @3xl:py-16">
            <div className="flex items-center justify-between text-[11px] tracking-[0.28em] uppercase" style={anim("po-fade", 2100, 800)}>
              <span className="opacity-70">{t.access}</span>
              <span className="tabular-nums opacity-50">{t.no} {no}</span>
            </div>
            <div style={anim("po-line", 2200, 900)} className="h-px origin-left bg-white/25 rtl:origin-right" />
            <div>
              <p className="text-[11px] tracking-[0.28em] uppercase opacity-55" style={anim("po-rise", 2300, 800)}>{t.prepared}</p>
              <h1 className="mt-3 text-[clamp(2.6rem,13cqw,5.4rem)] leading-[0.95] font-black tracking-[-0.03em] uppercase" style={anim("po-rise", 2450, 1000)}>
                {who}<span className="block text-white/55">{t.headline}</span>
              </h1>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-white/65" style={anim("po-rise", 2650, 900)}>{t.body}</p>
            <div style={anim("po-rise", 2800, 900)} className="space-y-6">
              <div>
                <p className="text-lg font-semibold">{title}</p>
              </div>
              {priceBlock("text-white", "text-white/40")}
              {sizes((on) => `h-10 min-w-10 cursor-pointer border px-3 text-sm font-semibold transition-colors ${on ? "border-white bg-white text-black" : "border-white/25 text-white/80 hover:border-white/60"}`)}
              <a href={go} className="flex h-14 items-center justify-center bg-white text-sm font-bold tracking-[0.2em] text-black uppercase transition-colors hover:bg-[#8FC7EF]">{t.cta}</a>
              <div className="flex items-end justify-between gap-4 border-t border-white/15 pt-5">
                <div><p className="mb-2 text-[11px] tracking-[0.22em] uppercase opacity-55">{t.expires}</p>{clock("flex gap-5")}</div>
              </div>
              <p className="text-xs text-white/40">{t.note}</p>
            </div>
          </div>
        </div>
        <div className="po-grain pointer-events-none absolute inset-0" />
      </div>
    );

  /* ----------------------------- ATELIER ---------------------------- */
  if (design === "atelier")
    return (
      <div key={replayKey} dir={rtl ? "rtl" : "ltr"} lang={lang} className="site-font po-root @container relative min-h-full w-full overflow-hidden bg-[#ece6dc] text-[#1b1713]">
        <div className="grid min-h-full @3xl:grid-cols-[1fr_1.05fr]">
          <div className="flex items-center justify-center px-7 pt-9 @3xl:px-14 @3xl:py-14">
            <div className="relative w-full max-w-[420px]">
              <div className="aspect-[4/5] overflow-hidden rounded-t-[999px] bg-[#d9d1c4]" style={anim("po-iris", 150, 1500)}>{photo}</div>
              <div className="absolute -bottom-3 start-1/2 -translate-x-1/2 rounded-full bg-[#1b1713] px-5 py-2 text-[11px] font-semibold tracking-[0.22em] whitespace-nowrap text-[#ece6dc] uppercase rtl:translate-x-1/2" style={anim("po-rise", 1300, 800)}>
                {fmt(discount)} {t.iqd} {t.off}
              </div>
            </div>
          </div>
          <div className="flex flex-col justify-center gap-6 px-7 pt-10 pb-10 @3xl:px-14 @3xl:py-16">
            <div className="flex items-center justify-between" style={anim("po-fade", 900, 800)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/logo-black.svg" alt="Capitres" className="h-3.5 w-auto shrink-0" />
              <span className="ms-3 text-end text-[10px] leading-4 tracking-[0.2em] uppercase opacity-60">{t.access} · {t.no} {no}</span>
            </div>
            <div style={anim("po-line", 1000, 900)} className="h-px origin-left bg-[#1b1713]/30 rtl:origin-right" />
            <div>
              <p className="text-[11px] tracking-[0.26em] uppercase opacity-55" style={anim("po-rise", 1150, 800)}>{t.prepared}</p>
              <h1 className="mt-2 text-[clamp(2.4rem,12cqw,4.6rem)] leading-[1] font-light tracking-[-0.03em]" style={anim("po-rise", 1250, 1000)}>
                {who},<br /><span className="font-black">{t.headline}</span>
              </h1>
            </div>
            <p className="max-w-md text-[15px] leading-relaxed opacity-70" style={anim("po-rise", 1450, 900)}>{t.body}</p>
            <div style={anim("po-rise", 1600, 900)} className="space-y-6">
              <p className="text-xl font-semibold">{title}</p>
              {priceBlock("text-[#1b1713]", "text-[#1b1713]/45")}
              {sizes((on) => `h-10 min-w-10 cursor-pointer rounded-full border px-3 text-sm font-semibold transition-colors ${on ? "border-[#1b1713] bg-[#1b1713] text-[#ece6dc]" : "border-[#1b1713]/25 hover:border-[#1b1713]/70"}`)}
              <a href={go} className="flex h-14 items-center justify-center rounded-full bg-[#1b1713] text-sm font-bold tracking-[0.18em] text-[#ece6dc] uppercase transition-transform hover:scale-[1.015]">{t.cta}</a>
              <div className="border-t border-[#1b1713]/20 pt-5"><p className="mb-2 text-[11px] tracking-[0.22em] uppercase opacity-55">{t.expires}</p>{clock("flex gap-6")}</div>
              <p className="text-xs opacity-50">{t.note}</p>
            </div>
          </div>
        </div>
        <div className="po-grain pointer-events-none absolute inset-0" />
      </div>
    );

  /* ----------------------------- MATCHDAY --------------------------- */
  return (
    <div key={replayKey} dir={rtl ? "rtl" : "ltr"} lang={lang} className="site-font po-root @container relative min-h-full w-full overflow-hidden bg-[#0B1620] text-[#12202b]">
      <div className="pointer-events-none absolute inset-0 opacity-[0.12]" style={{ backgroundImage: "repeating-linear-gradient(90deg, #8FC7EF 0 1px, transparent 1px 64px)" }} />
      <div className="relative z-10 flex min-h-full items-center justify-center px-4 py-10 @3xl:py-16">
        <div className="w-full max-w-[460px] drop-shadow-[0_30px_50px_rgba(0,0,0,0.55)]" style={anim("po-ticket", 200, 1300)}>
          {/* upper part */}
          <div className="relative rounded-t-[22px] bg-[#f2efe8] px-6 pt-6 pb-5">
            <div className="flex items-center justify-between">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/logo-black.svg" alt="Capitres" className="h-3.5 w-auto" />
              <span className="rounded-full border border-[#12202b]/40 px-3 py-1 text-[10px] font-bold tracking-[0.22em] uppercase">{t.admit}</span>
            </div>
            <div className="mt-5 grid grid-cols-[1fr_auto] items-end gap-4">
              <div className="min-w-0">
                <p className="text-[10px] tracking-[0.24em] uppercase opacity-55">{t.prepared}</p>
                <h1 className="mt-1 truncate text-[clamp(2rem,9cqw,3rem)] leading-none font-black tracking-[-0.03em] uppercase">{who}</h1>
                <p className="mt-1 text-sm font-semibold opacity-70">{t.headline}</p>
              </div>
              <div className="text-end">
                <p className="text-[10px] tracking-[0.24em] uppercase opacity-55">{t.no}</p>
                <p className="text-2xl leading-none font-black tabular-nums">{no}</p>
              </div>
            </div>
            <div className="mt-5 aspect-[4/5] overflow-hidden rounded-xl bg-[#d9d4c8]" style={anim("po-fade", 900, 1000)}>{photo}</div>
            <div className="mt-4 flex items-end justify-between gap-4">
              <div className="min-w-0"><p className="truncate text-base font-bold">{title}</p>{priceBlock("text-[#12202b]", "text-[#12202b]/45")}</div>
            </div>
            <div className="mt-4">{sizes((on) => `h-9 min-w-9 cursor-pointer rounded-md border px-2.5 text-sm font-bold transition-colors ${on ? "border-[#12202b] bg-[#12202b] text-[#f2efe8]" : "border-[#12202b]/30 hover:border-[#12202b]"}`)}</div>
            {/* notches */}
            <span className="absolute -start-3 -bottom-3 z-10 h-6 w-6 rounded-full bg-[#0B1620]" />
            <span className="absolute -end-3 -bottom-3 z-10 h-6 w-6 rounded-full bg-[#0B1620]" />
          </div>
          {/* perforation */}
          <div className="relative h-0 bg-[#f2efe8]"><div className="absolute inset-x-5 -top-px border-t-2 border-dashed border-[#12202b]/30" /></div>
          {/* stub */}
          <div className="rounded-b-[22px] bg-[#f2efe8] px-6 pt-6 pb-6">
            <div className="flex items-center justify-between gap-4">
              <div><p className="text-[10px] tracking-[0.22em] uppercase opacity-55">{t.expires}</p><div className="mt-2">{clock("flex gap-4")}</div></div>
              <Barcode code={code} tone="bg-[#12202b]" delay={1100} />
            </div>
            <a href={go} className="mt-5 flex h-14 items-center justify-center rounded-xl bg-[#0B1620] text-sm font-bold tracking-[0.2em] text-[#8FC7EF] uppercase transition-transform hover:scale-[1.015]">{t.cta}</a>
            <p className="mt-3 text-center text-[11px] opacity-50">{t.note}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The private customer page: the chosen look, with a one-hour timer pinned at the top that is visible from the first
 * moment. `stickyTop` keeps it clear of the phone preview's status bar. */
export default function PrivateOffer(props: Omit<React.ComponentProps<typeof Offer>, "timeLeft"> & { days?: number; stickyTop?: number; /** Seconds left of this link's countdown (from the server). */ secondsLeft?: number }) {
  const { days: _days, stickyTop = 0, secondsLeft, ...rest0 } = props;
  const rest = rest0;
  void _days; // the link's own validity (days) is a separate setting; the page timer is always one hour
  const t = T[rest.lang ?? "en"];
  const own = rest.design === "iraq90" || rest.design === "iraq90swipe";
  const left = useSessionTimer(rest.replayKey ?? 0, own ? IRAQ90_SESSION_SECONDS : SESSION_SECONDS, secondsLeft);
  // The welcome only runs on a real customer link, for the three main looks.
  const wants = !!rest.href && (own || rest.design === "classic") && secondsLeft !== 0;
  const [intro, setIntro] = useState(wants);
  const done = useCallback(() => setIntro(false), []);
  const showIntro = intro;
  const lang = rest.lang ?? "en";
  return (
    <div lang={lang} data-intro={showIntro ? "on" : undefined} className="site-font flex min-h-full flex-col [&>.po-root]:flex-1">
      <TimerBar design={rest.design} left={left} label={t.held} ended={t.ended} top={stickyTop} />
      <Offer {...rest} timeLeft={left} />
      {showIntro && <Intro lang={lang} who={rest.name.trim() || t.friend} title={rest.product.title[lang] || rest.product.title.en} hours={1} left={left} accent={BAR_THEME[rest.design].accent} onDone={done} />}
    </div>
  );
}
