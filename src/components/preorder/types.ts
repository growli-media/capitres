export type OfferLang = "en" | "ar" | "ku";
export type OfferDesign = "noir" | "atelier" | "matchday";

export const OFFER_DESIGNS: { id: OfferDesign; name: string; note: string }[] = [
  { id: "noir", name: "Noir", note: "Black, full-bleed photo, one quiet line of type." },
  { id: "atelier", name: "Atelier", note: "Warm paper, arched photo, editorial layout." },
  { id: "matchday", name: "Matchday", note: "A match ticket with a barcode and a tear-off stub." },
];

/** What the private page needs to know about a product (already reduced to plain values). */
export type OfferProduct = {
  slug: string;
  title: Record<OfferLang, string>;
  image: string | null;
  /** Integer IQD. */
  price: number;
  compareAt: number | null;
  /** Sizes that still have stock. */
  sizes: string[];
  category: string;
};

export const isOfferDesign = (v: unknown): v is OfferDesign => v === "noir" || v === "atelier" || v === "matchday";
