"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "@phosphor-icons/react";
import { Link } from "@/i18n/navigation";
import { useCurrency } from "@/components/currency/CurrencyProvider";
import { formatCurrency } from "@/lib/money";
import SetCover from "./SetCover";
import type { Prices } from "@/lib/bundles/shared";

type Lang = "en" | "ar" | "ku";
interface Data { id: string; name: Record<Lang, string>; delaySec: number; key?: string; price: Prices; normal: Prices; percent: number; save: Prices; images: string[]; cover: string | null; coverCutout: boolean }

const T: Record<Lang, { tag: string; save: string; cta: string }> = {
  en: { tag: "Set offer", save: "Save", cta: "See the set" },
  ar: { tag: "عرض الطقم", save: "وفّر", cta: "شاهد الطقم" },
  ku: { tag: "پێشنیاری سێت", save: "پاشەکەوت", cta: "سێتەکە ببینە" },
};

const SEEN = "capitres_setpop_";
const get = (s: Storage, k: string) => { try { return s.getItem(k); } catch { return null; } };
const put = (s: Storage, k: string, v: string) => { try { s.setItem(k, v); } catch { /* private mode */ } };

/** Popup that offers a set on the product pages the dashboard picked, after the delay it set. Once per visit per set. */
export default function SetPopup() {
  const path = usePathname() ?? "";
  const lang = ((path.match(/^\/(en|ar|ku)(?=\/|$)/)?.[1]) ?? "en") as Lang;
  const slug = path.match(/^\/(?:en|ar|ku)\/products\/([^/?#]+)/)?.[1];
  const { currency } = useCurrency();
  const [d, setD] = useState<Data | null>(null);

  useEffect(() => {
    if (!slug) return;
    let dead = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const ks: string[] = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k?.startsWith("capitres_setkey_")) ks.push(`${k.slice(16)}:${localStorage.getItem(k)}`);
      }
    } catch { /* ignore */ }
    fetch(`/api/sets/popup?slug=${encodeURIComponent(decodeURIComponent(slug))}&ks=${encodeURIComponent(ks.join(","))}`)
      .then((r) => (r.ok ? (r.json() as Promise<{ show: boolean } & Partial<Data>>) : null))
      .then((j) => {
        if (dead || !j?.show || !j.id || get(sessionStorage, SEEN + j.id)) return;
        const data = j as Data;
        let tries = 0;
        const show = () => {
          if (dead) return;
          // Never on top of the signup popup: wait a little for it to go.
          if (document.querySelector("div.fixed.inset-0.z-\\[90\\]") && tries++ < 6) { timer = setTimeout(show, 4000); return; }
          put(sessionStorage, SEEN + data.id, "1");
          setD(data);
        };
        timer = setTimeout(show, Math.max(0, data.delaySec) * 1000);
      })
      .catch(() => {});
    return () => { dead = true; if (timer) clearTimeout(timer); setD(null); };
  }, [slug]);

  if (!d) return null;
  const t = T[lang];
  const href = `/sets/${d.id}${d.key ? `?k=${encodeURIComponent(d.key)}` : ""}`;
  const m = (p: Prices) => formatCurrency(p[currency], currency, lang);
  return (
    <div className="fixed inset-x-3 bottom-3 z-[80] sm:inset-x-auto sm:bottom-6 sm:end-6 sm:w-[360px]" role="dialog" aria-label={d.name[lang]}>
      <div className="relative border border-line bg-paper p-5 shadow-[0_18px_60px_rgba(0,0,0,0.25)]">
        <button type="button" aria-label="Close" onClick={() => setD(null)} className="absolute end-2 top-2 flex h-9 w-9 cursor-pointer items-center justify-center text-ink/60 hover:text-ink">
          <X size={16} />
        </button>
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] rtl:tracking-normal text-ink/55">{t.tag}</p>
        <p className="mt-1 pe-8 text-base font-black leading-tight">{d.name[lang]}</p>
        {d.cover && (
          <SetCover src={d.cover} alt="" lang={lang} currency={currency} name={d.name[lang]} pieces={d.images.length || 3}
            price={d.price} normal={d.normal} percent={d.percent} text={false} cutout={d.coverCutout} sizes="180px" className="mx-auto mt-3 w-44" />
        )}
        {!d.cover && d.images.length > 0 && (
          <div className="mt-3 grid grid-cols-3 gap-1.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {d.images.map((src, i) => <img key={i} src={src} alt="" className="aspect-[4/5] w-full bg-studio object-cover" />)}
          </div>
        )}
        <div className="mt-4">
          {d.percent > 0 && <p className="price text-sm text-ink/55 line-through">{m(d.normal)}</p>}
          <p className="price text-3xl font-black tracking-tight">{m(d.price)}</p>
          {d.percent > 0 && <p className="mt-1 text-xs font-bold">{t.save} {d.percent}% · {m(d.save)}</p>}
        </div>
        <Link href={href} onClick={() => setD(null)} className="mt-4 block cursor-pointer bg-ink px-5 py-3 text-center text-xs font-bold uppercase tracking-[0.14em] rtl:tracking-normal text-paper">
          {t.cta}
        </Link>
      </div>
    </div>
  );
}
