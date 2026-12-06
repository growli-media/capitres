import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { catalog } from "@/lib/catalog";
import PrivateOffer from "@/components/preorder/PrivateOffer";
import { toOfferProduct } from "@/components/preorder/offer-product";
import { isOfferDesign, type OfferLang } from "@/components/preorder/types";

export const metadata: Metadata = { title: "Private pre-order", robots: { index: false, follow: false } };

/** DEMO of the page a customer lands on from a private pre-order link. Stateless: name, discount, days, product
 * and design come from the link itself; nothing is stored or checked. The real one-per-customer version is not
 * live yet. Covers the site header and footer on purpose (a focus page). */
export default async function PreOrderDemoPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ n?: string; d?: string; e?: string; p?: string; v?: string; c?: string; x?: string; m?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const name = (sp.n ?? "").slice(0, 30);
  const discount = Math.min(Math.max(Number(sp.d) || 10000, 0), 100000);
  const days = Math.min(Math.max(Number(sp.e) || 7, 1), 30);
  const design = isOfferDesign(sp.v) ? sp.v : "classic";
  const deposit = sp.x === undefined || sp.x === "" ? 30 : Math.min(Math.max(Number(sp.x) || 0, 0), 100);
  const maxQty = Math.min(Math.max(Number(sp.m) || 3, 1), 10);
  const code = (sp.c ?? "PREVIEW0000").replace(/[^A-Za-z0-9]/g, "").slice(0, 16) || "PREVIEW0000";

  const all = await catalog.getProducts();
  const pool = all.filter((p) => !p.giftCard);
  const chosen = pool.find((p) => p.slug === sp.p) ?? pool.find((p) => p.variants.some((v) => v.stock > 0)) ?? pool[0];
  if (!chosen) return null;
  const lang = (["en", "ar", "ku"].includes(locale) ? locale : "en") as OfferLang;

  return (
    <div className="fixed inset-0 z-[300] overflow-y-auto bg-black">
      <div className="min-h-dvh [&>*]:min-h-dvh">
        <PrivateOffer
          design={design}
          product={toOfferProduct(chosen)}
          name={name}
          discount={discount}
          days={days}
          deposit={deposit}
          maxQty={maxQty}
          code={code}
          lang={lang}
          href={`/${locale}/products/${chosen.slug}`}
        />
      </div>
    </div>
  );
}
