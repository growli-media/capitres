import type { Product } from "@/lib/catalog/types";
import type { OfferProduct } from "./types";

/** Reduces a catalog product to plain, serialisable values for the private page. */
export function toOfferProduct(p: Product): OfferProduct {
  const first = p.images[0]?.src;
  const image = !first ? null : typeof first === "string" ? first : first.src;
  return {
    slug: p.slug,
    title: { en: p.title.en, ar: p.title.ar, ku: p.title.ku },
    image,
    price: p.price.amount,
    compareAt: p.compareAtPrice?.amount ?? null,
    sizes: p.variants.filter((v) => v.stock > 0).map((v) => v.size),
    category: p.category,
  };
}
