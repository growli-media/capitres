"use client";

import { useEffect, useState, type FormEvent } from "react";
import { metaIdentify, metaTrack } from "@/lib/analytics/meta";
import { trackViewContent } from "@/lib/analytics/track";
import { iqdPerUsd } from "@/lib/money";
import { shippingRateIntl } from "@/lib/commerce/config";
import type { GesRateQuote } from "@/lib/shipping/ges";
import type { OfferLang, OfferProduct } from "./types";
import { quoteOffer, depositFor } from "@/lib/preorder/quote";

export { depositFor };

/** Class strings that let the same order flow wear each look. */
export type Skin = {
  label: string; // small caps labels
  rule: string; // hairlines
  chip: (on: boolean) => string; // size chips
  step: string; // quantity buttons
  input: string;
  primary: string;
  ghost: string;
  panel: string; // the "price table" box
  note: string; // deposit explainer box
  strong: string;
};

const O: Record<OfferLang, Record<string, string>> = {
  en: {
    size: "Size", pickSize: "Choose your size", qty: "How many", max: "Up to {n} per person",
    publicPrice: "Public price", yourPrice: "Your price", perPiece: "per piece", youSave: "You save",
    total: "Total", depositNow: "Deposit to pay now", rest: "Pay the rest on delivery",
    whatDeposit: "What is the deposit?",
    depositBody: "A deposit of {p}% locks your piece in. We only start making it once the deposit is paid, so the one you reserved is yours. The remaining {r} IQD is paid when it arrives, on delivery. Not happy with the fit? Tell us before it ships.",
    noDepositBody: "Nothing to pay today. You pay the full amount when your order arrives, on delivery.",
    buyNow: "Buy now", yourDetails: "Your details", fullName: "Full name", phone: "WhatsApp number",
    city: "City", address: "Address / nearest landmark", back: "Back",
    confirm: "Confirm and pay deposit", confirmFree: "Confirm my order",
    thanks: "Your piece is reserved", thanksBody: "We will message you on WhatsApp with your deposit link. Once it is paid, we start making yours.",
    summary: "Your order", pieces: "pieces", piece: "piece", iqd: "IQD",
    demo: "Demo page: nothing is sent or charged.", pickFirst: "Choose a size first",
    secure: "Pay securely with Wayl. Delivery across Iraq.",
    delivery: "Delivery", free: "Free", sending: "One moment...",
    inside: "Inside Iraq", insideSub: "Free delivery. Pay the rest in cash when it arrives.",
    outside: "Outside Iraq", outsideSub: "Delivery price is worked out for your country. Paid in full online.",
    country: "Country", selectCountry: "Choose your country", calcShip: "Calculating delivery...", tryAgain: "Try again",
    shipNote: "Standard delivery", pickShip: "Choose a delivery option", errShipping: "We could not confirm the delivery price. Please choose your country again.",
    payAllBody: "Delivery outside Iraq is paid with your order, so the full amount is paid online now. We only start making your piece once it is paid.",
    confirmPay: "Confirm and pay", payTitle: "Payment", fullBody: "The full amount is paid securely online now. We only start making your piece once it is paid.", thanksFull: "We will message you on WhatsApp with your payment link. Once it is paid, we start making yours.", pickCountry: "Choose your country first",
    errUsed: "This private offer has already been used.", errStock: "Sorry, that size just sold out.", errDetails: "Please check your details. Use an Iraqi phone number.", errClosed: "This offer has ended.", errGeneric: "Something went wrong. Please try again.",
  },
  ar: {
    size: "المقاس", pickSize: "اختر مقاسك", qty: "الكمية", max: "حتى {n} للشخص",
    publicPrice: "السعر العام", yourPrice: "سعرك", perPiece: "للقطعة", youSave: "توفّر",
    total: "المجموع", depositNow: "العربون المطلوب الآن", rest: "الباقي عند التسليم",
    whatDeposit: "ما هو العربون؟",
    depositBody: "عربون {p}% يحجز قطعتك. لا نبدأ بتجهيزها إلا بعد دفع العربون، فتصبح القطعة التي حجزتها لك. المبلغ المتبقي {r} د.ع يُدفع عند وصول الطلب. غير مرتاح للقياس؟ أخبرنا قبل الشحن.",
    noDepositBody: "لا شيء للدفع اليوم. تدفع المبلغ كاملاً عند وصول طلبك.",
    buyNow: "اشترِ الآن", yourDetails: "بياناتك", fullName: "الاسم الكامل", phone: "رقم واتساب",
    city: "المدينة", address: "العنوان / أقرب نقطة دالة", back: "رجوع",
    confirm: "تأكيد ودفع العربون", confirmFree: "تأكيد طلبي",
    thanks: "تم حجز قطعتك", thanksBody: "سنراسلك على واتساب برابط دفع العربون. بعد الدفع نبدأ بتجهيز قطعتك.",
    summary: "طلبك", pieces: "قطع", piece: "قطعة", iqd: "د.ع",
    demo: "صفحة تجريبية: لا يتم إرسال أو خصم أي شيء.", pickFirst: "اختر المقاس أولاً",
    secure: "ادفع بأمان عبر وايل. التوصيل داخل العراق.",
    delivery: "التوصيل", free: "مجاني", sending: "لحظة...",
    inside: "داخل العراق", insideSub: "توصيل مجاني. تدفع الباقي نقداً عند الاستلام.",
    outside: "خارج العراق", outsideSub: "يُحسب سعر التوصيل حسب بلدك. الدفع كاملاً أونلاين.",
    country: "البلد", selectCountry: "اختر بلدك", calcShip: "جاري حساب التوصيل...", tryAgain: "حاول مرة أخرى",
    shipNote: "توصيل عادي", pickShip: "اختر خيار التوصيل", errShipping: "لم نتمكن من تأكيد سعر التوصيل. اختر بلدك من جديد.",
    payAllBody: "التوصيل خارج العراق يُدفع مع الطلب، لذلك يُدفع المبلغ كاملاً أونلاين الآن. لا نبدأ بتجهيز قطعتك إلا بعد الدفع.",
    confirmPay: "تأكيد ودفع", payTitle: "الدفع", fullBody: "يُدفع المبلغ كاملاً أونلاين بشكل آمن الآن. لا نبدأ بتجهيز قطعتك إلا بعد الدفع.", thanksFull: "سنراسلك على واتساب برابط الدفع. وبعد الدفع نبدأ بتجهيز قطعتك.", pickCountry: "اختر بلدك أولاً",
    errUsed: "تم استخدام هذا العرض الخاص من قبل.", errStock: "عذراً، نفد هذا المقاس للتو.", errDetails: "يرجى التحقق من بياناتك. استخدم رقم هاتف عراقي.", errClosed: "انتهى هذا العرض.", errGeneric: "حدث خطأ ما. حاول مرة أخرى.",
  },
  ku: {
    size: "قەبارە", pickSize: "قەبارەکەت هەڵبژێرە", qty: "چەند دانە", max: "تا {n} بۆ هەر کەسێک",
    publicPrice: "نرخی گشتی", yourPrice: "نرخی تۆ", perPiece: "بۆ هەر دانەیەک", youSave: "پاشەکەوت",
    total: "کۆی گشتی", depositNow: "بەیعانە کە ئێستا دەدرێت", rest: "ماوەکەی لە کاتی گەیاندن",
    whatDeposit: "بەیعانە چییە؟",
    depositBody: "بەیعانەی {p}% پارچەکەت دەگرێت. هەتا بەیعانە نەدرێت دەست بە دروستکردنی ناکەین، بۆیە ئەوەی گرتووتە هی تۆیە. ماوەکەی {r} د.ع کاتێک دەگات دەدرێت. ئەگەر قەبارەکە گونجاو نەبوو پێش ناردن پێمان بڵێ.",
    noDepositBody: "ئەمڕۆ هیچ نادرێت. هەموو بڕەکە کاتێک داواکارییەکەت دەگات دەدەیت.",
    buyNow: "ئێستا بکڕە", yourDetails: "زانیارییەکانت", fullName: "ناوی تەواو", phone: "ژمارەی واتساپ",
    city: "شار", address: "ناونیشان / نزیکترین نیشانە", back: "گەڕانەوە",
    confirm: "دڵنیابوونەوە و دانی بەیعانە", confirmFree: "داواکارییەکەم پشتڕاست بکەرەوە",
    thanks: "پارچەکەت گیرا", thanksBody: "لە واتساپ لینکی بەیعانەت بۆ دەنێرین. دوای پارەدان دەست بە دروستکردنی پارچەکەت دەکەین.",
    summary: "داواکارییەکەت", pieces: "دانە", piece: "دانە", iqd: "د.ع",
    demo: "پەڕەی تاقیکردنەوە: هیچ نانێردرێت و هیچ وەرناگیرێت.", pickFirst: "سەرەتا قەبارە هەڵبژێرە",
    secure: "بە سەلامەتی لە ڕێگەی وایلەوە پارە بدە. گەیاندن لە سەرتاسەری عێراق.",
    delivery: "گەیاندن", free: "بێبەرامبەر", sending: "یەک ساتێک...",
    inside: "ناوخۆی عێراق", insideSub: "گەیاندن بێبەرامبەرە. ئەوەی ماوە کاتی گەیشتن بە کاش دەدرێت.",
    outside: "دەرەوەی عێراق", outsideSub: "نرخی گەیاندن بەپێی وڵاتەکەت دیاری دەکرێت. بە تەواوی ئۆنلاین دەدرێت.",
    country: "وڵات", selectCountry: "وڵاتەکەت هەڵبژێرە", calcShip: "نرخی گەیاندن دەژمێردرێت...", tryAgain: "دووبارە هەوڵ بدەرەوە",
    shipNote: "گەیاندنی ئاسایی", pickShip: "جۆری گەیاندن هەڵبژێرە", errShipping: "نەتوانرا نرخی گەیاندن پشتڕاست بکرێتەوە. تکایە وڵاتەکەت دووبارە هەڵبژێرە.",
    payAllBody: "گەیاندن بۆ دەرەوەی عێراق لەگەڵ داواکارییەکەدا دەدرێت، بۆیە هەموو بڕەکە ئێستا ئۆنلاین دەدرێت. تەنها دوای پارەدان دەست بە دروستکردنی پارچەکەت دەکەین.",
    confirmPay: "پشتڕاستکردنەوە و پارەدان", payTitle: "پارەدان", fullBody: "هەموو بڕەکە ئێستا بە سەلامەتی ئۆنلاین دەدرێت. تەنها دوای پارەدان دەست بە دروستکردنی پارچەکەت دەکەین.", thanksFull: "لە واتساپ لینکی پارەدانت بۆ دەنێرین. دوای پارەدان دەست بە دروستکردنی پارچەکەت دەکەین.", pickCountry: "سەرەتا وڵات هەڵبژێرە",
    errUsed: "ئەم پێشنیارە تایبەتە پێشتر بەکارهاتووە.", errStock: "ببورە، ئەم قەبارەیە تازە تەواو بوو.", errDetails: "تکایە زانیارییەکانت بپشکنە. ژمارەی مۆبایلی عێراقی بەکاربهێنە.", errClosed: "ئەم پێشنیارە کۆتایی هات.", errGeneric: "هەڵەیەک ڕوویدا. تکایە دووبارە هەوڵ بدەرەوە.",
  },
};

const fmt = (n: number) => n.toLocaleString("en-US");
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));
export default function OrderPanel({
  lang, product, price, discount, depositPct, maxQty, who, skin, title, orderCode, initialSize,
}: {
  lang: OfferLang;
  product: OfferProduct;
  /** The customer's per-piece price. */
  price: number;
  discount: number;
  depositPct: number;
  maxQty: number;
  who: string;
  skin: Skin;
  title: string;
  /** On a real private link: the link code. The order goes to the server. Without it the panel is a preview. */
  orderCode?: string;
  /** Size to start with (for pages that already asked for one). */
  initialSize?: string | null;
}) {
  const t = O[lang];
  const [size, setSize] = useState<string | null>(initialSize && product.sizes.includes(initialSize) ? initialSize : null);
  const [qty, setQty] = useState(1);
  const [step, setStep] = useState<"pick" | "form" | "done">("pick");
  const [nameVal, setNameVal] = useState(who === "friend" ? "" : who);
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [addr, setAddr] = useState("");
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [region, setRegion] = useState<"IQ" | "INTL">("IQ");
  const [countries, setCountries] = useState<{ name: string; label: string }[] | null>(null);
  const [countryErr, setCountryErr] = useState(false);
  const [country, setCountry] = useState("");
  const [rate, setRate] = useState<GesRateQuote | null>(null);
  const [rateLoading, setRateLoading] = useState(false);
  const [rateErr, setRateErr] = useState(false);
  const [tier, setTier] = useState<string | null>(null);

  useEffect(() => {
    trackViewContent({ slug: product.slug, title: product.title.en, price: product.price, category: "pre-order" });
  }, [product.slug, product.title.en, product.price]);
  const needSize = product.sizes.length > 0;
  const tierUsd = tier === "Standard" ? null : rate?.available ? rate.tiers.find((x) => x.name === tier)?.priceUsd : undefined;
  const shippingIntl = region !== "INTL" || !tier ? undefined : tier === "Standard" ? shippingRateIntl() : tierUsd !== undefined && tierUsd !== null ? Math.round(tierUsd * iqdPerUsd()) : undefined;
  const q = quoteOffer({ unit: product.price, qty, discount, depositPct, region, shippingIntl });
  const intl = region === "INTL";
  const loadCountries = () => {
    setCountryErr(false);
    fetch(`/api/preorder/countries?locale=${lang}`).then((r) => r.json()).then((j: { countries?: { name: string; label: string }[] }) => {
      if (j.countries) setCountries(j.countries); else setCountryErr(true);
    }).catch(() => setCountryErr(true));
  };
  const changeQty = (n: number) => { setQty(n); if (intl && country) void quoteShipping(country, n); };
  const chooseRegion = (r: "IQ" | "INTL") => {
    setRegion(r);
    if (r === "INTL" && !countries) loadCountries();
  };
  const quoteShipping = async (c: string, n: number = qty) => {
    setCountry(c); setRate(null); setTier(null); setRateErr(false);
    if (!c) return;
    setRateLoading(true);
    try {
      const res = await fetch("/api/shipping/rates", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ toCountry: c, totalPhysicalQty: n }) });
      if (!res.ok) throw new Error("rate");
      const quote = (await res.json()) as GesRateQuote;
      setRate(quote);
      if (!quote.available) setTier("Standard");
    } catch { setRateErr(true); }
    setRateLoading(false);
  };
  // The crossed-out price is the real price: the "was" price when the product is already marked down.
  const real = Math.max(product.compareAt ?? 0, product.price);
  const total = q.total;
  const dep = q.deposit;
  const rest = q.rest;
  /** Everything is paid now (100% deposit, or an order abroad): no "deposit" wording anywhere. */
  const full = dep > 0 && rest === 0;
  const piecesWord = qty === 1 ? t.piece : t.pieces;

  const buy = () => {
    if (needSize && !size) { setTried(true); return; }
    if (intl && !tier) { setTried(true); return; }
    // Paying everything online: Wayl asks for the details, so go straight to payment.
    if (full) { void submit(); return; }
    setStep("form");
  };
  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!orderCode) return setStep("done");
    if (busy) return;
    setBusy(true);
    setErr(null);
    metaIdentify({ phone, firstName: nameVal.split(" ")[0], lastName: nameVal.split(" ").slice(1).join(" "), city });
    metaTrack("InitiateCheckout", { content_type: "product", content_ids: [product.slug], content_name: title, content_category: "pre-order", num_items: qty, value: total, currency: "IQD" });
    try {
      const res = await fetch("/api/preorder/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: orderCode, size, qty, name: nameVal, phone, city, address: addr, locale: lang, region, shippingCountry: country, shippingMethod: tier }),
      });
      const j = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (res.ok && j.url) { window.location.assign(j.url); return; }
      const map: Record<string, string> = { used: t.errUsed, stock: t.errStock, details: t.errDetails, closed: t.errClosed, shipping: t.errShipping };
      setErr(map[j.error ?? ""] ?? t.errGeneric);
    } catch {
      setErr(t.errGeneric);
    }
    setBusy(false);
  };
  const row = "flex items-baseline justify-between gap-4 py-2";

  if (step === "done")
    return (
      <div className={`${skin.panel} p-6 text-center`} role="status">
        <p className="text-lg font-bold">{t.thanks}</p>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed opacity-70">{full ? t.thanksFull : t.thanksBody}</p>
        <div className={`mt-5 border-t pt-4 text-sm ${skin.rule}`}>
          <p className="font-semibold">{title}</p>
          <p className="mt-1 opacity-70">{size ? `${size} · ` : ""}{qty} {piecesWord} · {fmt(total)} {t.iqd}</p>
          {dep > 0 && !full && <p className="mt-1 opacity-70">{t.depositNow}: {fmt(dep)} {t.iqd}</p>}
        </div>
        <p className="mt-4 text-[11px] opacity-50">{t.demo}</p>
      </div>
    );

  if (step === "form")
    return (
      <form onSubmit={submit} className="space-y-4">
        <p className={`text-[11px] font-semibold tracking-[0.22em] uppercase ${skin.label}`}>{t.yourDetails}</p>
        <label className="block text-sm"><span className="mb-1 block text-xs opacity-65">{t.fullName}</span><input required value={nameVal} onChange={(e) => setNameVal(e.target.value)} autoComplete="name" className={skin.input} /></label>
        <label className="block text-sm"><span className="mb-1 block text-xs opacity-65">{t.phone}</span><input required value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" dir="ltr" placeholder={intl ? "+XX XXX XXX XXXX" : "+964 7XX XXX XXXX"} className={`${skin.input} text-start`} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm"><span className="mb-1 block text-xs opacity-65">{t.city}</span><input required value={city} onChange={(e) => setCity(e.target.value)} autoComplete="address-level2" className={skin.input} /></label>
          <label className="block text-sm"><span className="mb-1 block text-xs opacity-65">{t.address}</span><input required value={addr} onChange={(e) => setAddr(e.target.value)} autoComplete="street-address" className={skin.input} /></label>
        </div>
        <div className={`${skin.panel} px-4 py-2 text-sm`}>
          <p className="pt-2 text-[11px] font-semibold tracking-[0.22em] uppercase opacity-60">{t.summary}</p>
          <div className={row}><span className="min-w-0 truncate">{title}{size ? ` · ${size}` : ""}</span><span className="tabular-nums">× {qty}</span></div>
          <div className={`${row} border-t ${skin.rule}`}><span className="opacity-65">{t.delivery}</span><span className="tabular-nums">{q.shipping > 0 ? `${fmt(q.shipping)} ${t.iqd}` : t.free}</span></div>
          <div className={`${row} border-t ${skin.rule}`}><span>{t.total}</span><span className="font-bold tabular-nums">{fmt(total)} {t.iqd}</span></div>
          {dep > 0 && !full && <div className={`${row} border-t ${skin.rule}`}><span>{t.depositNow}</span><span className="font-bold tabular-nums">{fmt(dep)} {t.iqd}</span></div>}
        </div>
        {err && <p role="alert" className="text-sm font-semibold text-[#c0392b]">{err}</p>}
        <button type="submit" disabled={busy} className={`${skin.primary} disabled:opacity-60`}>{busy ? t.sending : full ? t.confirmPay : dep > 0 ? t.confirm : t.confirmFree}</button>
        <button type="button" onClick={() => setStep("pick")} className={skin.ghost}>{t.back}</button>
        {!orderCode && <p className="text-center text-[11px] opacity-50">{t.demo}</p>}
      </form>
    );

  return (
    <div className="space-y-6">
      {needSize && (
        <div>
          <p className={`mb-2 text-[11px] font-semibold tracking-[0.22em] uppercase ${skin.label}`}>{t.size}</p>
          <div className="flex flex-wrap gap-2">
            {product.sizes.map((s) => (
              <button key={s} type="button" onClick={() => setSize(s === size ? null : s)} aria-pressed={size === s} className={skin.chip(size === s)}>{s}</button>
            ))}
          </div>
          {tried && !size && <p className="mt-2 text-xs font-semibold text-[#c0392b]" role="alert">{t.pickSize}</p>}
        </div>
      )}

      <div>
        <p className={`mb-2 text-[11px] font-semibold tracking-[0.22em] uppercase ${skin.label}`}>{t.qty}</p>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1" dir="ltr">
            <button type="button" aria-label="−" onClick={() => changeQty(Math.max(1, qty - 1))} disabled={qty <= 1} className={`${skin.step} disabled:opacity-35`}>−</button>
            <span className="w-10 text-center text-lg font-bold tabular-nums" aria-live="polite">{qty}</span>
            <button type="button" aria-label="+" onClick={() => changeQty(Math.min(maxQty, qty + 1))} disabled={qty >= maxQty} className={`${skin.step} disabled:opacity-35`}>+</button>
          </div>
          <span className="text-xs opacity-60">{fill(t.max, { n: maxQty })}</span>
        </div>
      </div>

      <div>
        <p className={`mb-2 text-[11px] font-semibold tracking-[0.22em] uppercase ${skin.label}`}>{t.delivery}</p>
        <div role="radiogroup" className="grid grid-cols-2 gap-3">
          {([["IQ", t.inside, t.insideSub], ["INTL", t.outside, t.outsideSub]] as const).map(([r, ttl, sub]) => (
            <button key={r} type="button" role="radio" aria-checked={region === r} onClick={() => chooseRegion(r)} className={`${skin.chip(region === r)} !h-auto flex-col items-start gap-1 !px-3 !py-3 text-start`}>
              <span className="text-sm font-bold">{ttl}</span>
              <span className="text-[11px] leading-snug font-normal opacity-75">{sub}</span>
            </button>
          ))}
        </div>
        {intl && (
          <div className="mt-4 space-y-3">
            {countryErr ? (
              <button type="button" onClick={loadCountries} className="text-sm font-semibold underline">{t.tryAgain}</button>
            ) : (
              <label className="block text-sm"><span className="mb-1 block text-xs opacity-65">{t.country}</span>
                <select value={country} onChange={(e) => quoteShipping(e.target.value)} disabled={!countries} className={`${skin.input} cursor-pointer`}>
                  <option value="">{t.selectCountry}</option>
                  {(countries ?? []).map((c) => <option key={c.name} value={c.name}>{c.label}</option>)}
                </select>
              </label>
            )}
            {rateLoading && <p className="text-xs opacity-65">{t.calcShip}</p>}
            {rateErr && <button type="button" onClick={() => quoteShipping(country)} className="text-sm font-semibold underline">{t.tryAgain}</button>}
            {!rateLoading && !rateErr && rate && (
              <div role="radiogroup" className="grid grid-cols-2 gap-2">
                {(rate.available ? [...rate.tiers].sort((a, b) => a.priceUsd - b.priceUsd).map((x) => ({ n: x.name as string, p: Math.round(x.priceUsd * iqdPerUsd()) })) : [{ n: "Standard", p: shippingRateIntl() }]).map((x) => (
                  <button key={x.n} type="button" role="radio" aria-checked={tier === x.n} onClick={() => setTier(x.n)} className={`${skin.chip(tier === x.n)} !h-auto flex-col gap-0.5 !px-3 !py-2.5`}>
                    <span className="text-sm font-bold">{x.n === "Standard" ? t.shipNote : x.n}</span>
                    <span className="text-xs tabular-nums opacity-80">{fmt(x.p)} {t.iqd}</span>
                  </button>
                ))}
              </div>
            )}
            {tried && !tier && <p className="text-xs font-semibold text-[#c0392b]" role="alert">{country ? t.pickShip : t.pickCountry}</p>}
          </div>
        )}
      </div>

      <div className={`${skin.panel} px-4 py-2 text-sm`}>
        <div className={row}><span className="opacity-65">{t.publicPrice}</span><span className="tabular-nums line-through opacity-55">{fmt(real)} {t.iqd}</span></div>
        <div className={`${row} border-t ${skin.rule}`}><span className="font-semibold">{t.yourPrice} <span className="text-xs font-normal opacity-60">/ {t.perPiece}</span></span><span className={`text-lg font-black tabular-nums ${skin.strong}`}>{fmt(price)} {t.iqd}</span></div>
        {(qty > 1 || real > product.price) && real > price && <div className={`${row} border-t ${skin.rule}`}><span className="opacity-65">{t.youSave}</span><span className="tabular-nums">{fmt((real - price) * qty)} {t.iqd}</span></div>}
        <div className={`${row} border-t ${skin.rule}`}><span className="opacity-65">{t.delivery}</span><span className="tabular-nums">{intl && !tier ? "—" : q.shipping > 0 ? `${fmt(q.shipping)} ${t.iqd}` : t.free}</span></div>
        <div className={`${row} border-t ${skin.rule}`}><span className="font-semibold">{t.total} · {qty} {piecesWord}</span><span className="font-bold tabular-nums">{fmt(total)} {t.iqd}</span></div>
        {dep > 0 && !full && (
          <>
            <div className={`${row} border-t ${skin.rule}`}><span className="font-semibold">{t.depositNow} <span className="text-xs font-normal opacity-60">({depositPct}%)</span></span><span className="text-lg font-black tabular-nums">{fmt(dep)} {t.iqd}</span></div>
            {rest > 0 && <div className={`${row} border-t ${skin.rule}`}><span className="opacity-65">{t.rest}</span><span className="tabular-nums opacity-80">{fmt(rest)} {t.iqd}</span></div>}
          </>
        )}
      </div>

      <div className={`${skin.note} px-4 py-3`}>
        <p className="text-xs font-bold tracking-wide">{intl ? t.delivery : full ? t.payTitle : t.whatDeposit}</p>
        <p className="mt-1 text-[13px] leading-relaxed opacity-75">{intl ? t.payAllBody : full ? t.fullBody : dep > 0 ? fill(t.depositBody, { p: depositPct, r: fmt(rest) }) : t.noDepositBody}</p>
      </div>

      <div>
        {err && <p role="alert" className="mb-3 text-sm font-semibold text-[#c0392b]">{err}</p>}
        <button type="button" onClick={buy} disabled={busy} className={`${skin.primary} disabled:opacity-60`}>{busy ? t.sending : full ? t.confirmPay : t.buyNow}</button>
        <p className="mt-3 text-center text-[11px] opacity-50">{t.secure}</p>
      </div>
    </div>
  );
}
