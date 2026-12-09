"use client";

import { useState, type CSSProperties, type FormEvent, type ReactNode } from "react";

export type PopupDesign = "classic" | "corner" | "noir" | "sheet" | "card";
export type PopupLang = "en" | "ar" | "ku";
export type FieldMode = "off" | "optional" | "required";
/** Which fields the form asks for. At least one is on; if both are optional the visitor must fill one. */
export type PopupMode = { email: FieldMode; phone: FieldMode };

export const POPUP_DESIGNS: { id: PopupDesign; name: string; note: string }[] = [
  { id: "classic", name: "Classic", note: "Website style. The whole product on one side, the form on the other. Chosen." },
  { id: "corner", name: "Corner", note: "Small card in the corner. Does not block the page, so it is the least annoying." },
  { id: "noir", name: "Noir", note: "Full-screen black with a giant 10%. Loud, premium, hard to miss." },
  { id: "sheet", name: "Sheet", note: "Slides up from the bottom like a phone app. Best on mobile." },
  { id: "card", name: "Member card", note: "A membership card drops in, so joining feels like getting something." },
];

const T: Record<PopupLang, Record<string, string>> = {
  en: {
    eyebrow: "Capitres Club", title: "10% off your first order", titleShort: "Get 10% off",
    body: "Join the club and get 10% off, plus first access to private drops.", email: "Your email", emailOpt: "Your email (optional)", phone: "WhatsApp number (optional)", phoneReq: "WhatsApp number",
    errPhone: "Enter a valid WhatsApp number", errOne: "Enter your email or WhatsApp number", doneBodyNoEmail: "Here is your code. Save it, it works once.",
    cta: "Get my 10%", no: "No thanks", fine: "One use only. Unsubscribe any time.", err: "Enter a valid email",
    doneTitle: "You are in", doneBody: "Here is your code. We also sent it to your email.", code: "Your code", copy: "Copy", copied: "Copied", shop: "Start shopping",
    off: "off", member: "Member", since: "Since",
    forProduct: "Starting with the {name} you are looking at.", perk1: "10% off your first order", perk2: "First access to new drops", perk3: "Private pre-order links",
  },
  ar: {
    eyebrow: "نادي كابتريس", title: "خصم 10% على طلبك الأول", titleShort: "احصل على خصم 10%",
    body: "انضم إلى النادي واحصل على خصم 10% مع أولوية الوصول إلى الإصدارات الخاصة.", email: "بريدك الإلكتروني", emailOpt: "بريدك الإلكتروني (اختياري)", phone: "رقم واتساب (اختياري)", phoneReq: "رقم واتساب",
    errPhone: "أدخل رقم واتساب صحيحاً", errOne: "أدخل بريدك أو رقم واتساب", doneBodyNoEmail: "هذا هو كودك. احتفظ به، يعمل مرة واحدة.",
    cta: "احصل على خصمي", no: "لا شكراً", fine: "للاستخدام مرة واحدة. يمكنك إلغاء الاشتراك في أي وقت.", err: "أدخل بريداً صحيحاً",
    doneTitle: "تم تسجيلك", doneBody: "هذا هو كودك. أرسلناه أيضاً إلى بريدك.", code: "كودك", copy: "نسخ", copied: "تم النسخ", shop: "ابدأ التسوق",
    off: "خصم", member: "عضو", since: "منذ",
    forProduct: "ابتداءً من {name} الذي تتصفحه الآن.", perk1: "خصم 10% على طلبك الأول", perk2: "أولوية الوصول للإصدارات الجديدة", perk3: "روابط طلب مسبق خاصة",
  },
  ku: {
    eyebrow: "کلوبی کاپیترێس", title: "10% داشکاندن لە یەکەم داواکاریتدا", titleShort: "10% داشکاندن وەربگرە",
    body: "بەشداری کلوبەکە بکە و 10% داشکاندن و دەستپێگەیشتنی یەکەم بۆ دەرچوونە تایبەتەکان وەربگرە.", email: "ئیمەیڵەکەت", emailOpt: "ئیمەیڵەکەت (ئارەزوومەندانە)", phone: "ژمارەی واتساپ (ئارەزوومەندانە)", phoneReq: "ژمارەی واتساپ",
    errPhone: "ژمارەیەکی واتساپی دروست بنووسە", errOne: "ئیمەیڵ یان ژمارەی واتساپ بنووسە", doneBodyNoEmail: "ئەمە کۆدەکەتە. هەڵیبگرە، تەنها یەک جار کار دەکات.",
    cta: "داشکاندنەکەم وەربگرە", no: "نەخێر سوپاس", fine: "تەنها یەک جار. هەر کاتێک دەتوانیت بەشداری هەڵبوەشێنیتەوە.", err: "ئیمەیڵێکی دروست بنووسە",
    doneTitle: "بەشدار بوویت", doneBody: "ئەمە کۆدەکەتە. بۆ ئیمەیڵەکەشت نێردرا.", code: "کۆدەکەت", copy: "کۆپی", copied: "کۆپی کرا", shop: "دەست بە کڕین بکە",
    off: "داشکاندن", member: "ئەندام", since: "لە",
    forProduct: "دەستپێکردن بە {name} کە ئێستا سەیری دەکەیت.", perk1: "10% داشکاندن لە یەکەم داواکاری", perk2: "دەستپێگەیشتنی یەکەم بۆ دەرچوونە نوێیەکان", perk3: "لینکی پێش‌داواکاری تایبەت",
  },
};

export type SubmitFn = (email: string, phone: string) => Promise<string | null>;

/** Text for a language with the discount number swapped in (the base copy is written for 10%). */
function tFor(lang: PopupLang, percent: number): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(T[lang])) out[k] = v.replace(/10%/g, `${percent}%`);
  return out;
}

const anim = (name: string, delay = 0, dur = 700): CSSProperties => ({ animation: `${name} ${dur}ms cubic-bezier(.2,.7,.2,1) ${delay}ms both` });

type Skin = { input: string; btn: string; ghost: string; text: string; sub: string; ring: string };

/** The signup form shared by every look: email (and optionally WhatsApp), then the code. Demo only: nothing is sent. */
function Form({ lang, mode, percent, onSubmit, skin, onClose, extra }: { percent: number; onSubmit?: SubmitFn; lang: PopupLang; mode: PopupMode; skin: Skin; onClose: () => void; extra?: (code: string) => ReactNode }) {
  const t = tFor(lang, percent);
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [bad, setBad] = useState<"err" | "errPhone" | "errOne" | null>(null);
  const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);
  const [code, setCode] = useState("");
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const em = mode.email === "off" ? "" : email.trim();
    const ph = mode.phone === "off" ? "" : phone.trim();
    if (em ? !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em) : mode.email === "required") return setBad("err");
    if (ph ? !/^\+?[\d\s\-()]{7,20}$/.test(ph) || ph.replace(/\D/g, "").length < 7 : mode.phone === "required") return setBad("errPhone");
    if (!em && !ph) return setBad("errOne");
    if (!onSubmit) {
      setCode("CLUB" + percent + "-" + Math.random().toString(36).slice(2, 6).toUpperCase());
      return setDone(true);
    }
    setBusy(true);
    const got = await onSubmit(em, ph);
    setBusy(false);
    if (!got) return setBad("err");
    setCode(got);
    setDone(true);
  };
  if (done)
    return (
      <div role="status" className="space-y-4" style={anim("po-rise", 0, 500)}>
        <p className={`text-2xl font-black tracking-tight ${skin.text}`}>{t.doneTitle}</p>
        <p className={`text-sm leading-relaxed ${skin.sub}`}>{mode.email !== "off" && email.trim() ? t.doneBody : t.doneBodyNoEmail}</p>
        <div className={`flex items-center justify-between gap-3 border-2 border-dashed px-4 py-3 ${skin.ring}`}>
          <div><p className={`text-[10px] tracking-[0.2em] uppercase ${skin.sub}`}>{t.code}</p><p className={`text-lg font-bold tabular-nums ${skin.text}`} dir="ltr">{code}</p></div>
          <button type="button" onClick={() => { navigator.clipboard?.writeText(code).catch(() => {}); setCopied(true); }} className={`cursor-pointer text-xs font-bold tracking-wider uppercase ${skin.text}`}>{copied ? t.copied : t.copy}</button>
        </div>
        {extra?.(code)}
        <button type="button" onClick={onClose} className={skin.btn}>{t.shop}</button>
      </div>
    );
  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      {mode.email !== "off" && <input value={email} onChange={(e) => { setEmail(e.target.value); setBad(null); }} type="email" inputMode="email" autoComplete="email" placeholder={mode.email === "optional" ? t.emailOpt : t.email} aria-label={mode.email === "optional" ? t.emailOpt : t.email} dir="ltr" className={`${skin.input} text-start`} />}
      {mode.phone !== "off" && <input value={phone} onChange={(e) => { setPhone(e.target.value); setBad(null); }} type="tel" inputMode="tel" autoComplete="tel" placeholder={mode.phone === "optional" ? t.phone : t.phoneReq} aria-label={mode.phone === "optional" ? t.phone : t.phoneReq} dir="ltr" className={`${skin.input} text-start`} />}
      {bad && <p role="alert" className="text-xs font-semibold text-[#e0564a]">{t[bad]}</p>}
      <button type="submit" disabled={busy} className={`${skin.btn} disabled:opacity-60`}>{t.cta}</button>
      <button type="button" onClick={onClose} className={skin.ghost}>{t.no}</button>
      <p className={`text-center text-[11px] ${skin.sub}`}>{t.fine}</p>
    </form>
  );
}

const closeBtn = (onClose: () => void, cls: string) => (
  <button type="button" onClick={onClose} aria-label="Close" className={`absolute end-3 top-3 z-20 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-lg leading-none ${cls}`}>×</button>
);

/** The popup itself. It fills its container (absolute, inset-0), so the lab can place it over a phone or a browser. */
export default function SignupPopup({ design, lang, mode, image, productName = null, percent = 10, onSubmit, onClose }: { percent?: number; /** Real site: saves the email and returns the code. Omit for the demo (nothing is sent). */ onSubmit?: SubmitFn; design: PopupDesign; lang: PopupLang; mode: PopupMode; image: string | null; /** The product page the visitor is on (shown on the picture). Null on other pages. */ productName?: string | null; onClose: () => void }) {
  const t = tFor(lang, percent);
  const dir = lang === "en" ? "ltr" : "rtl";
  const photo = image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={image} alt="" className="h-full w-full object-cover object-top" />
  ) : (
    <div className="h-full w-full bg-gradient-to-br from-[#5A7387] to-[#1B3445]" />
  );
  const full = image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={image} alt="" className="mx-auto block h-auto max-h-[22rem] w-full object-contain @3xl:h-full @3xl:max-h-none @3xl:object-cover" />
  ) : (
    <div className="h-full w-full bg-gradient-to-br from-[#5A7387] to-[#1B3445]" />
  );
  const root = "site-font pp-root @container absolute inset-0 z-30";

  if (design === "classic") {
    const skin: Skin = { input: "h-12 w-full border border-[#b7b5ac] bg-white px-4 text-sm outline-none transition-colors focus:border-[#0a0a0a]", btn: "flex h-12 w-full cursor-pointer items-center justify-center bg-[#0a0a0a] text-[13px] font-semibold tracking-[0.14em] text-[#f4f3ef] uppercase transition-colors hover:bg-[#2a2926]", ghost: "mx-auto block cursor-pointer text-xs font-semibold tracking-[0.12em] text-[#0a0a0a]/55 uppercase hover:text-[#0a0a0a]", text: "text-[#0a0a0a]", sub: "text-[#0a0a0a]/60", ring: "border-[#0a0a0a]/30" };
    const perks = [t.perk1, t.perk2, t.perk3];
    return (
      <div dir={dir} lang={lang} className={`${root} flex items-center justify-center p-4`} style={anim("po-fade", 0, 400)} onKeyDown={(e) => e.key === "Escape" && onClose()}>
        <div className="absolute inset-0 bg-[#0a0a0a]/60 backdrop-blur-[2px]" onClick={onClose} />
        <div className="relative grid max-h-full w-full max-w-[880px] grid-rows-[auto_1fr] overflow-y-auto bg-[#f4f3ef] text-[#0a0a0a] shadow-[0_40px_100px_rgba(0,0,0,0.5)] @3xl:grid-cols-[0.9fr_1fr] @3xl:grid-rows-1" style={anim("pp-pop", 100, 700)} role="dialog" aria-modal="true" aria-label={t.title}>
          {closeBtn(onClose, "bg-white/85 text-[#0a0a0a] hover:bg-white @3xl:bg-transparent")}
          {/* The product the visitor is looking at, whole, with its name and a 10% seal on the picture. */}
          <div className="relative overflow-hidden bg-[#eceae4] @3xl:aspect-[4/5]">
            <div className="h-full w-full" style={anim("po-ken", 150, 2600)}>{full}</div>
            <span className="absolute start-3 top-3 flex h-10 items-center justify-center bg-[#0a0a0a] px-4 text-[15px] font-black tracking-tight text-[#f4f3ef] shadow-lg" dir="ltr" style={anim("pp-big", 600, 900)}>-{percent}%</span>
            {productName && (
              <span className="absolute inset-x-3 bottom-3 truncate bg-[#f4f3ef]/92 px-3 py-2 text-[11px] font-bold tracking-[0.16em] uppercase backdrop-blur" style={anim("po-rise", 800, 700)}>{productName}</span>
            )}
          </div>
          <div className="flex flex-col justify-center gap-4 p-6 @3xl:p-10">
            <p className="text-[11px] font-semibold tracking-[0.22em] uppercase opacity-55" style={anim("po-rise", 250, 600)}>{t.eyebrow}</p>
            <h2 className="text-[clamp(1.7rem,6cqw,2.6rem)] leading-[0.95] font-extrabold tracking-[-0.03em] uppercase" style={anim("po-rise", 350, 700)}>{t.title}</h2>
            <p className="text-sm leading-relaxed opacity-65" style={anim("po-rise", 450, 700)}>{productName ? t.forProduct.replace("{name}", productName) : t.body}</p>
            <ul className="space-y-1.5" style={anim("po-rise", 550, 700)}>
              {perks.map((k) => (
                <li key={k} className="flex items-center gap-2 text-[13px] font-medium">
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0"><path d="M2.5 7.5l3 3 6-7" /></svg>{k}
                </li>
              ))}
            </ul>
            <div style={anim("po-rise", 650, 700)}><Form lang={lang} mode={mode} percent={percent} onSubmit={onSubmit} skin={skin} onClose={onClose} /></div>
          </div>
        </div>
      </div>
    );
  }

  if (design === "corner") {
    const skin: Skin = { input: "h-11 w-full rounded-xl border border-black/15 bg-white px-3.5 text-sm outline-none focus:border-black", btn: "flex h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-[#0a0a0a] text-[12px] font-bold tracking-[0.12em] text-white uppercase hover:bg-[#2a2926]", ghost: "mx-auto block cursor-pointer text-[11px] font-semibold text-black/50 hover:text-black", text: "text-[#0a0a0a]", sub: "text-black/55", ring: "border-black/25" };
    return (
      <div dir={dir} lang={lang} className={`${root} pointer-events-none flex items-end p-3 @3xl:p-6`}>
        <div className="pointer-events-auto relative w-full max-w-[360px] rounded-2xl bg-white p-4 text-[#0a0a0a] shadow-[0_20px_60px_rgba(0,0,0,0.35)] ring-1 ring-black/10" style={anim("po-rise", 0, 700)} role="dialog" aria-label={t.title}>
          {closeBtn(onClose, "text-black/50 hover:text-black")}
          <div className="flex gap-3 pe-6">
            <div className="h-16 w-14 shrink-0 overflow-hidden rounded-lg">{photo}</div>
            <div><p className="text-[10px] font-semibold tracking-[0.2em] uppercase opacity-50">{t.eyebrow}</p><p className="mt-0.5 text-base leading-tight font-extrabold">{t.title}</p></div>
          </div>
          <div className="mt-3"><Form lang={lang} mode={mode} percent={percent} onSubmit={onSubmit} skin={skin} onClose={onClose} /></div>
        </div>
      </div>
    );
  }

  if (design === "noir") {
    const skin: Skin = { input: "h-12 w-full border-0 border-b border-white/40 bg-transparent px-0 text-base text-white outline-none placeholder:text-white/35 focus:border-white", btn: "flex h-13 w-full cursor-pointer items-center justify-center bg-white text-[13px] font-bold tracking-[0.2em] text-black uppercase hover:bg-[#8FC7EF]", ghost: "mx-auto block cursor-pointer text-xs tracking-[0.18em] text-white/50 uppercase hover:text-white", text: "text-white", sub: "text-white/55", ring: "border-white/35" };
    return (
      <div dir={dir} lang={lang} className={`${root} overflow-y-auto bg-[#0a0a0a] text-white`} style={anim("po-fade", 0, 500)} role="dialog" aria-modal="true" aria-label={t.title}>
        {closeBtn(onClose, "text-white/60 hover:text-white")}
        <div className="absolute inset-0 opacity-30"><div className="h-full w-full" style={anim("po-ken", 100, 4000)}>{photo}</div></div>
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/70 to-black/50" />
        <div className="po-grain pointer-events-none absolute inset-0" />
        <div className="relative z-10 mx-auto flex min-h-full max-w-[560px] flex-col justify-center gap-6 px-8 py-12 text-center">
          <p className="text-[11px] tracking-[0.34em] uppercase text-white/60" style={anim("po-rise", 300, 700)}>{t.eyebrow}</p>
          <p className="text-[clamp(6rem,38cqw,12rem)] leading-[0.8] font-black tracking-[-0.06em]" dir="ltr" style={anim("pp-big", 150, 1100)}>{percent}%</p>
          <p className="text-xl font-light tracking-wide" style={anim("po-rise", 700, 800)}>{t.title.replace(/^\d+%\s*/, "")}</p>
          <div className="text-start" style={anim("po-rise", 900, 800)}><Form lang={lang} mode={mode} percent={percent} onSubmit={onSubmit} skin={skin} onClose={onClose} /></div>
        </div>
      </div>
    );
  }

  if (design === "sheet") {
    const skin: Skin = { input: "h-12 w-full rounded-2xl border border-white/15 bg-white/8 px-4 text-sm text-white outline-none placeholder:text-white/35 focus:border-[#8FC7EF]", btn: "flex h-12 w-full cursor-pointer items-center justify-center rounded-2xl bg-[#8FC7EF] text-[13px] font-bold tracking-[0.1em] text-[#0B1620] uppercase hover:bg-[#a6d4f3]", ghost: "mx-auto block cursor-pointer text-xs font-semibold text-white/55 hover:text-white", text: "text-white", sub: "text-white/55", ring: "border-[#8FC7EF]/50" };
    return (
      <div dir={dir} lang={lang} className={`${root} flex items-end justify-center @3xl:items-center`} style={anim("po-fade", 0, 350)}>
        <div className="absolute inset-0 bg-black/50 backdrop-blur-[3px]" onClick={onClose} />
        <div className="relative w-full max-w-[480px] rounded-t-[28px] bg-[#0B1620] px-6 pt-3 pb-7 text-white shadow-2xl @3xl:rounded-[28px] @3xl:pt-8" style={anim("pp-sheet", 100, 700)} role="dialog" aria-modal="true" aria-label={t.title}>
          <span className="mx-auto mb-4 block h-1 w-10 rounded-full bg-white/25 @3xl:hidden" />
          {closeBtn(onClose, "hidden bg-white/10 text-white @3xl:flex")}
          <div className="mb-4 flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#8FC7EF] text-xl font-black text-[#0B1620]" dir="ltr">{percent}%</div>
            <div><p className="text-[10px] font-semibold tracking-[0.22em] text-[#8FC7EF] uppercase">{t.eyebrow}</p><p className="mt-0.5 text-xl leading-tight font-extrabold">{t.titleShort}</p></div>
          </div>
          <p className="mb-4 text-sm leading-relaxed text-white/60">{t.body}</p>
          <Form lang={lang} mode={mode} percent={percent} onSubmit={onSubmit} skin={skin} onClose={onClose} />
        </div>
      </div>
    );
  }

  /* card */
  const skin: Skin = { input: "h-12 w-full border border-[#b7b5ac] bg-white px-4 text-sm outline-none focus:border-[#0B1620]", btn: "flex h-12 w-full cursor-pointer items-center justify-center bg-[#0B1620] text-[13px] font-bold tracking-[0.16em] text-[#8FC7EF] uppercase hover:bg-[#12202b]", ghost: "mx-auto block cursor-pointer text-xs font-semibold tracking-[0.12em] text-[#0B1620]/55 uppercase hover:text-[#0B1620]", text: "text-[#0B1620]", sub: "text-[#0B1620]/60", ring: "border-[#0B1620]/30" };
  return (
    <div dir={dir} lang={lang} className={`${root} flex items-center justify-center overflow-y-auto p-4`} style={anim("po-fade", 0, 400)}>
      <div className="absolute inset-0 bg-[#050c13]/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-[420px]" role="dialog" aria-modal="true" aria-label={t.title}>
        <div className="relative z-10 mx-auto -mb-10 aspect-[1.6/1] w-[86%] rotate-[-4deg] overflow-hidden rounded-2xl bg-gradient-to-br from-[#1b2630] via-[#0a0a0a] to-[#1b2630] p-5 text-white shadow-[0_24px_50px_rgba(0,0,0,0.5)] ring-1 ring-white/15" style={anim("pp-drop", 150, 1000)}>
          <div className="absolute -end-10 -top-10 h-40 w-40 rounded-full bg-[#8FC7EF]/20 blur-2xl" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-white.svg" alt="Capitres" className="h-3.5 w-auto" />
          <p className="absolute start-5 bottom-12 text-[10px] tracking-[0.3em] text-white/55 uppercase">{t.eyebrow}</p>
          <p className="absolute start-5 bottom-5 text-xl font-black tracking-wide" dir="ltr">{percent}% {t.off}</p>
          <p className="absolute end-5 bottom-5 text-[10px] tracking-[0.2em] text-[#8FC7EF] uppercase">{t.member}</p>
        </div>
        <div className="relative rounded-2xl bg-[#f4f3ef] px-6 pt-14 pb-6 text-[#0B1620] shadow-2xl" style={anim("po-rise", 500, 800)}>
          {closeBtn(onClose, "text-[#0B1620]/50 hover:text-[#0B1620]")}
          <h2 className="text-center text-2xl leading-tight font-extrabold tracking-tight">{t.title}</h2>
          <p className="mt-2 mb-5 text-center text-sm leading-relaxed text-[#0B1620]/60">{t.body}</p>
          <Form lang={lang} mode={mode} percent={percent} onSubmit={onSubmit} skin={skin} onClose={onClose} />
        </div>
      </div>
    </div>
  );
}
