import { catalog } from "@/lib/catalog";
import { listBundles } from "@/lib/bundles/store";
import { bundleOpen, realPrices, savings, sumPrices } from "@/lib/bundles/shared";
import SetBanner, { type ShelfSet } from "./SetBanner";

/** The public, open sets, as banners above the shop's product grid. Private-link sets never appear here. */
export default async function SetShelf({ locale }: { locale: string }) {
  const lang = (["en", "ar", "ku"].includes(locale) ? locale : "en") as "en" | "ar" | "ku";
  const sets = (await listBundles()).filter((b) => b.access === "public" && bundleOpen(b)).slice(0, 2);
  const out: ShelfSet[] = [];
  for (const b of sets) {
    const products = await Promise.all(b.slugs.map((s) => catalog.getProduct(s).catch(() => undefined)));
    if (products.some((p) => !p || !p.images[0])) continue;
    const normal = sumPrices(products.map((p) => realPrices({ price: p!.price.amount, byCurrency: p!.priceByCurrency, compareAt: p!.compareAtPrice?.amount, compareAtByCurrency: p!.compareAtPriceByCurrency })));
    const sv = savings(normal, b.price);
    out.push({ id: b.id, name: b.name, tagline: b.tagline, cover: b.cover, coverText: b.coverText, coverCutout: b.coverCutout, coverTone: b.coverTone, images: products.map((p) => p!.images[0]), price: b.price, normal, save: sv.amount, percent: sv.percent });
  }
  if (out.length === 0) return null;
  return (
    <section className="container-x space-y-4 pt-10 md:pt-14">
      {out.map((s) => <SetBanner key={s.id} set={s} lang={lang} />)}
    </section>
  );
}
