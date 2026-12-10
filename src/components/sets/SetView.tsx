"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import SetCover from "./SetCover";
import { Link } from "@/i18n/navigation";
import type { Currency, ProductImage } from "@/lib/catalog/types";
import type { LocalizedString } from "@/lib/content";
import { useCart } from "@/lib/cart/store";
import { useCurrency } from "@/components/currency/CurrencyProvider";
import { formatCurrency } from "@/lib/money";
import { savings, setShares, sumPrices, type Prices } from "@/lib/bundles/shared";

export interface SetItem {
  slug: string;
  title: LocalizedString;
  image: ProductImage;
  /** What it sells for now (used to split the set price across items). */
  prices: Prices;
  /** Its real price before any markdown (used for the crossed-out total and the saving). */
  real: Prices;
  variants: { id: string; size: string; stock: number }[];
  colors: { key: string; name: LocalizedString }[];
}

type Lang = "en" | "ar" | "ku";

const T: Record<Lang, { set: string; pick: string; size: string; add: string; soldOut: string; save: string; normal: string; off: string; items: (n: number) => string; added: string; viewCart: string; chooseSize: string }> = {
  en: { set: "Set", pick: "Choose your sizes", size: "Size", add: "Add the set to cart", soldOut: "Sold out", save: "You save", normal: "Bought separately", off: "off", items: (n) => `${n} pieces`, added: "Added", viewCart: "Your cart is open", chooseSize: "Choose a size for every piece" },
  ar: { set: "طقم", pick: "اختر مقاساتك", size: "المقاس", add: "أضف الطقم إلى السلة", soldOut: "نفد", save: "توفّر", normal: "السعر منفرداً", off: "خصم", items: (n) => `${n} قطع`, added: "تمت الإضافة", viewCart: "السلة مفتوحة", chooseSize: "اختر مقاساً لكل قطعة" },
  ku: { set: "سێت", pick: "قەبارەکانت هەڵبژێرە", size: "قەبارە", add: "سێتەکە بخە ناو سەبەتە", soldOut: "تەواو بوو", save: "پاشەکەوت دەکەیت", normal: "بە جیا", off: "داشکاندن", items: (n) => `${n} پارچە`, added: "زیادکرا", viewCart: "سەبەتە کراوەتەوە", chooseSize: "بۆ هەموو پارچەیەک قەبارە هەڵبژێرە" },
};

const CUR: Currency[] = ["IQD", "USD", "EUR"];

export default function SetView({
  id, name, tagline, cover, coverText = true, coverCutout = false, coverTone = "dark", lang, items, price, accessKey,
}: {
  id: string;
  name: LocalizedString;
  tagline?: LocalizedString;
  cover?: string | null;
  coverText?: boolean;
  coverCutout?: boolean;
  coverTone?: "dark" | "light";
  lang: Lang;
  items: SetItem[];
  price: Prices;
  accessKey?: string;
}) {
  const t = T[lang];
  const { currency } = useCurrency();
  const addLine = useCart((s) => s.addLine);
  const [size, setSize] = useState<Record<string, string>>({});
  const [color, setColor] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");

  // Remember a private link on this device so the set popup can appear on the product pages the admin picked.
  useEffect(() => {
    if (!accessKey) return;
    try { localStorage.setItem(`capitres_setkey_${id}`, accessKey); } catch { /* private mode */ }
  }, [id, accessKey]);

  const normal = useMemo(() => sumPrices(items.map((i) => i.real)), [items]);
  const save = savings(normal, price);
  const soldOut = items.some((i) => !i.variants.some((v) => v.stock > 0));
  const showSave = save.percent > 0;

  function add() {
    const picks = items.map((i) => i.variants.find((v) => v.size === size[i.slug] && v.stock > 0));
    if (picks.some((p) => !p)) { setMsg(t.chooseSize); return; }
    const shares = setShares(price, items.map((i) => i.prices));
    const group = `${id}:${Date.now()}`;
    items.forEach((it, n) => {
      const v = picks[n]!;
      const col = it.colors.find((c) => c.key === (color[it.slug] ?? it.colors[0]?.key));
      addLine({
        key: `${it.slug}:${v.id}:${col?.key ?? "default"}:${group}`,
        productSlug: it.slug,
        variantId: v.id,
        size: v.size,
        colorKey: col?.key,
        colorName: col?.name,
        qty: 1,
        unitAmount: shares.IQD[n],
        unitAmountByCurrency: { IQD: shares.IQD[n], USD: shares.USD[n], EUR: shares.EUR[n] },
        title: it.title,
        image: it.image,
        bundle: { id, group, key: accessKey, name },
      });
    });
    setMsg(t.added);
  }

  const money = (p: Prices) => formatCurrency(p[currency], currency, lang);

  return (
    <div className="container-x pb-24 pt-10 md:pt-16">
      <p className="text-[11px] font-bold uppercase tracking-[0.22em] rtl:tracking-normal text-ink/55">{t.set} · {t.items(items.length)}</p>
      <h1 className="mt-2 max-w-3xl text-3xl font-black tracking-tight md:text-5xl">{name[lang]}</h1>
      {tagline?.[lang] && <p className="mt-3 max-w-2xl text-base text-ink/70 md:text-lg">{tagline[lang]}</p>}

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div>
          <p className="mb-4 text-sm font-semibold text-ink/70">{t.pick}</p>
          <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((it) => {
              const inStock = it.variants.filter((v) => v.stock > 0);
              return (
                <li key={it.slug} className="border border-line">
                  <Link href={`/products/${it.slug}`} className="relative block aspect-[4/5] overflow-hidden bg-studio">
                    <Image src={it.image.src} alt={it.image.alt[lang]} fill sizes="(min-width:1280px) 22vw, (min-width:640px) 40vw, 90vw" className="object-cover" />
                  </Link>
                  <div className="p-4">
                    <p className="text-sm font-bold">{it.title[lang]}</p>
                    <p className="price mt-0.5 text-xs text-ink/60">{it.real[currency] > it.prices[currency] && <s className="me-1.5 opacity-70">{money(it.real)}</s>}{money(it.prices)}</p>
                    {it.colors.length > 1 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {it.colors.map((c) => {
                          const on = (color[it.slug] ?? it.colors[0].key) === c.key;
                          return (
                            <button key={c.key} type="button" onClick={() => setColor((m) => ({ ...m, [it.slug]: c.key }))}
                              className={`cursor-pointer border px-2.5 py-1 text-[11px] font-semibold ${on ? "border-ink bg-ink text-paper" : "border-line text-ink/70"}`}>
                              {c.name[lang]}
                            </button>
                          );
                        })}
                      </div>
                    )}
                    <div className="mt-3">
                      <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.16em] rtl:tracking-normal text-ink/50">{t.size}</p>
                      {inStock.length === 0 ? (
                        <p className="text-xs font-semibold text-ink/55">{t.soldOut}</p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {inStock.map((v) => {
                            const on = size[it.slug] === v.size;
                            return (
                              <button key={v.id} type="button" onClick={() => { setSize((m) => ({ ...m, [it.slug]: v.size })); setMsg(""); }}
                                className={`min-w-10 cursor-pointer border px-3 py-2 text-xs font-bold ${on ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"}`}>
                                {v.size}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          {cover && (
            <SetCover
              src={cover} alt={name[lang]} lang={lang} currency={currency} name={name[lang]} pieces={items.length}
              price={price} normal={normal} percent={save.percent} text={coverText} tone={coverTone} cutout={coverCutout} priority
              sizes="(min-width: 1024px) 380px, 100vw" className="mb-4 w-full"
            />
          )}
          <div className="border border-line p-6">
            {showSave && (
              <p className="price text-base text-ink/55 line-through decoration-1">{money(normal)}</p>
            )}
            <p className="price text-4xl font-black tracking-tight md:text-5xl">{money(price)}</p>
            {showSave && (
              <div className="mt-4 border-t border-line pt-4">
                <p className="text-sm font-bold">
                  {t.save} {save.percent}% · {money(save.amount)}
                </p>
                <p className="price mt-1 text-xs text-ink/55">
                  {CUR.filter((c) => c !== currency).map((c) => formatCurrency(save.amount[c], c, lang)).join(" · ")}
                </p>
              </div>
            )}
            <button type="button" onClick={add} disabled={soldOut}
              className="mt-6 w-full cursor-pointer bg-ink px-6 py-4 text-sm font-bold uppercase tracking-[0.14em] rtl:tracking-normal text-paper transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40">
              {soldOut ? t.soldOut : t.add}
            </button>
            {msg && <p className="mt-3 text-xs font-semibold text-ink/70" role="status">{msg}</p>}
          </div>
        </aside>
      </div>
    </div>
  );
}
