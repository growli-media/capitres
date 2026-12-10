"use client";

import Image from "next/image";
import SetCover from "./SetCover";
import { ArrowRight } from "@phosphor-icons/react";
import { Link } from "@/i18n/navigation";
import type { ProductImage } from "@/lib/catalog/types";
import type { LocalizedString } from "@/lib/content";
import { useCurrency } from "@/components/currency/CurrencyProvider";
import { formatCurrency } from "@/lib/money";
import type { Prices } from "@/lib/bundles/shared";

export interface ShelfSet {
  id: string;
  name: LocalizedString;
  tagline: LocalizedString;
  images: ProductImage[];
  cover: string | null;
  coverText: boolean;
  coverTone: "dark" | "light";
  price: Prices;
  normal: Prices;
  save: Prices;
  percent: number;
}

type Lang = "en" | "ar" | "ku";
const T: Record<Lang, { tag: string; pieces: (n: number) => string; cta: string; save: string }> = {
  en: { tag: "Set offer", pieces: (n) => `${n} pieces, one price`, cta: "Shop set", save: "Save" },
  ar: { tag: "عرض الطقم", pieces: (n) => `${n} قطع بسعر واحد`, cta: "تسوّق الطقم", save: "وفّر" },
  ku: { tag: "پێشنیاری سێت", pieces: (n) => `${n} پارچە بە یەک نرخ`, cta: "سێتەکە بکڕە", save: "پاشەکەوت" },
};

/** A set shown among the shop's products, built to stand out: dark card, the pieces side by side, the crossed-out
 * normal price, the set price big and how much is saved in percent and money. */
export default function SetBanner({ set, lang }: { set: ShelfSet; lang: Lang }) {
  const { currency } = useCurrency();
  const t = T[lang];
  const m = (p: Prices) => formatCurrency(p[currency], currency, lang);
  return (
    <Link
      href={`/sets/${set.id}`}
      className={`group relative grid cursor-pointer overflow-hidden bg-ink text-paper ${set.cover ? "md:grid-cols-[1fr_24rem]" : "md:grid-cols-[1.05fr_1fr]"}`}
    >
      <div className="relative z-10 flex flex-col justify-center gap-4 p-6 md:p-10">
        <div className="flex flex-wrap items-center gap-2">
          <span className="bg-[#c8102e] px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.2em] rtl:tracking-normal text-white">{t.tag}</span>
          {set.percent > 0 && (
            <span className="border border-paper/40 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.2em] rtl:tracking-normal">-{set.percent}%</span>
          )}
        </div>
        <div>
          <h2 className="text-display text-3xl leading-[0.95] md:text-5xl">{set.name[lang]}</h2>
          <p className="mt-2 text-sm text-paper/65 md:text-base">{set.tagline[lang] || t.pieces(set.images.length)}</p>
        </div>
        <div>
          {set.percent > 0 && <p className="price text-sm text-paper/55 line-through">{m(set.normal)}</p>}
          <p className="price text-4xl font-black tracking-tight md:text-5xl">{m(set.price)}</p>
          {set.percent > 0 && (
            <p className="mt-2 text-sm font-bold text-[#ff5a5f]">
              {t.save} {set.percent}% · {m(set.save)}
            </p>
          )}
        </div>
        <span className="mt-1 inline-flex w-fit items-center gap-2 bg-paper px-6 py-3.5 text-xs font-bold uppercase tracking-[0.16em] rtl:tracking-normal text-ink transition-transform group-hover:translate-x-0.5">
          {t.cta}
          <ArrowRight size={14} weight="bold" className="rtl:-scale-x-100" aria-hidden="true" />
        </span>
      </div>
      {set.cover ? (
        <SetCover
          src={set.cover} alt={set.name[lang]} lang={lang} currency={currency} name={set.name[lang]} pieces={set.images.length}
          price={set.price} normal={set.normal} percent={set.percent} text={set.coverText} tone={set.coverTone}
          sizes="(min-width: 768px) 28vw, 100vw" className="w-full"
        />
      ) : (
      <div className="grid grid-cols-3 gap-px bg-paper/10">
        {set.images.slice(0, 3).map((img, i) => (
          <div key={i} className="relative aspect-[3/4] overflow-hidden bg-studio md:aspect-auto md:min-h-[26rem]">
            <Image src={img.src} alt={img.alt[lang]} fill sizes="(min-width: 768px) 20vw, 33vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
          </div>
        ))}
      </div>
      )}
    </Link>
  );
}
