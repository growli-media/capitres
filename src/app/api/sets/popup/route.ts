import { NextRequest, NextResponse } from "next/server";
import { catalog } from "@/lib/catalog";
import { listBundles } from "@/lib/bundles/store";
import { bundleAccess, bundleOpen, sumPrices, savings, realPrices } from "@/lib/bundles/shared";

/** Public: is there a set popup for this product page? Private-link sets only count for visitors who came in through
 * one of their links (the browser sends "id:code" pairs). Returns only what the popup shows. */
export async function GET(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get("slug") ?? "";
  const pairs = (request.nextUrl.searchParams.get("ks") ?? "").split(",").map((p) => p.split(":")).filter((p) => p.length === 2);
  const keyFor = (id: string) => pairs.find((p) => p[0] === id)?.[1];
  const none = NextResponse.json({ show: false });
  if (!slug) return none;

  const all = await listBundles();
  const b = all.find((x) => x.popup.enabled && x.popup.slugs.includes(slug) && bundleOpen(x) && bundleAccess(x, keyFor(x.id)));
  if (!b) return none;

  const products = await Promise.all(b.slugs.map((s) => catalog.getProduct(s).catch(() => undefined)));
  if (products.some((p) => !p)) return none;
  const normal = sumPrices(products.map((p) => realPrices({ price: p!.price.amount, byCurrency: p!.priceByCurrency, compareAt: p!.compareAtPrice?.amount, compareAtByCurrency: p!.compareAtPriceByCurrency })));
  const sv = savings(normal, b.price);
  const img = (p: NonNullable<(typeof products)[number]>) => {
    const f = p.images[0]?.src;
    return !f ? null : typeof f === "string" ? f : f.src;
  };
  return NextResponse.json({
    show: true,
    id: b.id,
    name: b.name,
    delaySec: b.popup.delaySec,
    key: b.access === "link" ? keyFor(b.id) : undefined,
    price: b.price,
    normal,
    percent: sv.percent,
    save: sv.amount,
    cover: b.cover,
    coverCutout: b.coverCutout,
    images: products.map((p) => img(p!)).filter(Boolean).slice(0, 3),
  }, { headers: { "Cache-Control": "private, no-store" } });
}
