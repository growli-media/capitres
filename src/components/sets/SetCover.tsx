import Image from "next/image";
import type { Currency } from "@/lib/catalog/types";
import { formatCurrency } from "@/lib/money";
import type { Prices } from "@/lib/bundles/shared";

type Lang = "en" | "ar" | "ku";

const OFF: Record<Lang, (p: number) => string> = {
  en: (p) => `${p}% OFF`,
  ar: (p) => `خصم ${p}%`,
  ku: (p) => `${p}% داشکاندن`,
};
const LINE: Record<Lang, (n: number, price: string, was: string) => string> = {
  en: (n, price, was) => `${n} pieces for ${price} instead of ${was}`,
  ar: (n, price, was) => `${n} قطع بـ ${price} بدل ${was}`,
  ku: (n, price, was) => `${n} پارچە بە ${price} لە جیاتی ${was}`,
};

/**
 * The set's cover picture. The whole picture is always shown (never cropped), so every product in it stays visible
 * on any screen shape: where the box is a different shape from the picture, the picture's own edges are stretched and
 * blurred behind it so the extra space blends in. The title, "% off" and the price line are real text written in the
 * viewer's language and currency (site fonts), so one text-free picture serves English, Arabic and Kurdish.
 * Text sizes follow the width of the box, so the same cover works on a phone, a card and a popup.
 */
export default function SetCover({
  src, alt, lang, currency, name, pieces, price, normal, percent, text, tone = "dark", cutout = false, priority, sizes, className = "",
}: {
  src: string;
  alt: string;
  lang: Lang;
  currency: Currency;
  name: string;
  pieces: number;
  price: Prices;
  normal: Prices;
  percent: number;
  /** Write the title, % off and price line on the picture (for text-free pictures). */
  text: boolean;
  tone?: "dark" | "light";
  /** A transparent cut-out of the people: centred, smaller, on a plain panel. */
  cutout?: boolean;
  priority?: boolean;
  sizes: string;
  /** Sets the shape and size of the box, for example "aspect-[4/5] w-full". */
  className?: string;
}) {
  const m = (p: Prices) => `\u2068${formatCurrency(p[currency], currency, lang)}\u2069`;
  const ink = tone === "light" ? "#ffffff" : "#0a0a0a";
  const rtl = lang !== "en";
  return (
    <div className={`relative overflow-hidden ${cutout ? "bg-gradient-to-b from-[#f4f4f2] to-[#dcdcd8]" : "bg-[#ececec]"} ${text || cutout ? "" : "aspect-[4/5]"} ${className}`} style={{ containerType: "inline-size" }}>
      {/* The picture's own edges, enlarged and blurred, fill any space around it. */}
      {!cutout && <Image src={src} alt="" aria-hidden="true" fill sizes="30vw" className="scale-125 object-cover blur-2xl" />}
      {text && (
        <div
          lang={lang}
          dir={rtl ? "rtl" : "ltr"}
          className="site-font relative flex flex-col items-center px-[6cqw] pb-[3cqw] pt-[6cqw] text-center"
          style={{ color: ink }}
        >
          {percent > 0 && <p className="font-semibold uppercase" style={{ fontSize: "3.4cqw", letterSpacing: rtl ? 0 : "0.22em" }}>{OFF[lang](percent)}</p>}
          <p className="mt-[1.6cqw] font-medium uppercase leading-none" style={{ fontSize: "9cqw", letterSpacing: rtl ? 0 : "0.02em" }}>{name}</p>
          {percent > 0 && <p className="mt-[2.2cqw] font-medium leading-snug" style={{ fontSize: "4.4cqw" }}>{LINE[lang](pieces, m(price), m(normal))}</p>}
        </div>
      )}
      {cutout ? (
        <div className="relative px-[14cqw] pb-[7cqw] pt-[3cqw]">
          <Image src={src} alt={alt} width={805} height={992} priority={priority} sizes={sizes} style={{ maskImage: "linear-gradient(to bottom, #000 78%, transparent)", WebkitMaskImage: "linear-gradient(to bottom, #000 78%, transparent)" }} className="mx-auto h-auto w-full" />
        </div>
      ) : (
      <>
      {/* With text, the picture sits below it and only its empty top margin is trimmed, so the text never covers the people. */}
      <div className={`relative ${text ? "aspect-square" : "absolute inset-0"}`}>
        <Image src={src} alt={alt} fill priority={priority} sizes={sizes} className={`object-bottom ${text ? "object-cover" : "object-contain"}`} />
      </div>
      </>
      )}
    </div>
  );
}
