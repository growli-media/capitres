import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { catalog } from "@/lib/catalog";
import PrivateOffer from "@/components/preorder/PrivateOffer";
import ApplyOfferCode from "@/components/preorder/ApplyOfferCode";
import { toOfferProduct } from "@/components/preorder/offer-product";
import type { OfferLang } from "@/components/preorder/types";
import { IRAQ90_SPOTS } from "@/components/preorder/iraq90-config";
import { countOrderedFor, getPreorderLink, isLinkOpen, recordOpened } from "@/lib/preorder/store";

export const metadata: Metadata = { title: "Capitres", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const CLOSED: Record<OfferLang, { title: string; body: string; shop: string }> = {
  en: { title: "This link is closed", body: "This private offer has ended or is no longer available.", shop: "Visit the shop" },
  ar: { title: "هذا الرابط مغلق", body: "انتهى هذا العرض الخاص أو لم يعد متاحاً.", shop: "تصفح المتجر" },
  ku: { title: "ئەم لینکە داخراوە", body: "ئەم پێشنیارە تایبەتە تەواو بووە یان چیتر بەردەست نییە.", shop: "بچۆ بۆ فرۆشگا" },
};

/** The page a customer lands on from a private pre-order link. Everything comes from the saved link: nothing in the
 * address can change the product, the price or the discount. Closed, expired or unknown links show a quiet closed page. */
export default async function PreOrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ c?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { c } = await searchParams;
  const lang = (["en", "ar", "ku"].includes(locale) ? locale : "en") as OfferLang;
  const got = c ? await getPreorderLink(String(c)).catch(() => null) : null;
  const live = got && !got.closed && isLinkOpen(got.link) ? got.link : null;
  const product = live ? (await catalog.getProduct(live.productSlug).catch(() => undefined)) : undefined;

  if (!live || !product) {
    const t = CLOSED[lang];
    return (
      <div dir={lang === "en" ? "ltr" : "rtl"} lang={lang} className="fixed inset-0 z-[300] flex items-center justify-center overflow-y-auto bg-[#0a0a0a] px-6 text-center text-white">
        <div className="max-w-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-white.svg" alt="Capitres" className="mx-auto h-4 w-auto" />
          <h1 className="mt-10 text-2xl font-bold">{t.title}</h1>
          <p className="mt-3 text-sm leading-relaxed text-white/60">{t.body}</p>
          <a href={`/${lang}/shop`} className="mt-8 inline-flex h-12 items-center justify-center border border-white/30 px-8 text-xs font-bold tracking-[0.18em] uppercase hover:bg-white hover:text-black">{t.shop}</a>
        </div>
      </div>
    );
  }

  if (!got?.opened) await recordOpened(live.code).catch(() => {});
  const remaining = live.design === "iraq90" ? Math.max(0, IRAQ90_SPOTS - (await countOrderedFor(live.productSlug).catch(() => 0))) : undefined;
  const pageLang = (["en", "ar", "ku"].includes(locale) ? locale : live.lang) as OfferLang;

  return (
    <div className="fixed inset-0 z-[300] overflow-y-auto bg-black">
      {live.promo && <ApplyOfferCode code={live.promo} />}
      <div className="min-h-dvh [&>*]:min-h-dvh">
        <PrivateOffer
          design={live.design}
          product={toOfferProduct(product)}
          name={live.name}
          discount={live.discount}
          days={live.days}
          deposit={live.deposit}
          maxQty={live.maxQty}
          code={live.code}
          remaining={remaining}
          lang={pageLang}
          href={`/${pageLang}/products/${product.slug}`}
        />
      </div>
    </div>
  );
}
