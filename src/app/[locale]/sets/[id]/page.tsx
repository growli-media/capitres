import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { catalog } from "@/lib/catalog";
import { getBundle } from "@/lib/bundles/store";
import { bundleAccess, bundleOpen, realPrices } from "@/lib/bundles/shared";
import SetView, { type SetItem } from "@/components/sets/SetView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Set", robots: { index: false, follow: false } };

/** A set page. Public sets open for anyone; private-link sets need ?k=<code> from one of the set's active links.
 * Everything shown (items, prices) comes from the saved set and the live catalog, never from the address. */
export default async function SetPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ k?: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const { k } = await searchParams;
  const bundle = await getBundle(id);
  if (!bundle || !bundleOpen(bundle) || !bundleAccess(bundle, k)) notFound();

  const products = await Promise.all(bundle.slugs.map((s) => catalog.getProduct(s).catch(() => undefined)));
  if (products.some((p) => !p || !p.images[0])) notFound();
  const items: SetItem[] = products.map((p) => ({
    slug: p!.slug,
    title: p!.title,
    image: p!.images[0],
    prices: { IQD: p!.price.amount, USD: p!.priceByCurrency.USD, EUR: p!.priceByCurrency.EUR },
    real: realPrices({ price: p!.price.amount, byCurrency: p!.priceByCurrency, compareAt: p!.compareAtPrice?.amount, compareAtByCurrency: p!.compareAtPriceByCurrency }),
    variants: p!.variants.map((v) => ({ id: v.id, size: v.size, stock: v.stock })),
    colors: p!.colors.map((c) => ({ key: c.key, name: c.name })),
  }));
  const lang = (["en", "ar", "ku"].includes(locale) ? locale : "en") as "en" | "ar" | "ku";
  return <SetView id={bundle.id} name={bundle.name} tagline={bundle.tagline} cover={bundle.cover} coverText={bundle.coverText} coverCutout={bundle.coverCutout} coverTone={bundle.coverTone} lang={lang} items={items} price={bundle.price} accessKey={bundle.access === "link" ? k : undefined} />;
}
