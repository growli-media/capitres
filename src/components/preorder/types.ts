export type OfferLang = "en" | "ar" | "ku";
export type OfferDesign = "classic" | "noir" | "atelier" | "matchday" | "stadium" | "poster" | "pitch" | "gazette" | "vault" | "iraq90";

export const OFFER_DESIGNS: { id: OfferDesign; name: string; note: string }[] = [
  { id: "classic", name: "Classic", note: "Like the website. Easiest to order: size, quantity, deposit, buy now." },
  { id: "noir", name: "Noir", note: "Black, full-bleed photo, one quiet line of type." },
  { id: "atelier", name: "Atelier", note: "Warm paper, arched photo, editorial layout." },
  { id: "matchday", name: "Matchday", note: "A match ticket with a barcode and a tear-off stub." },
  { id: "stadium", name: "Stadium", note: "Night navy, blurred photo, glass card with the full order flow." },
  { id: "poster", name: "Poster", note: "Matchday-poster blue, giant name, tilted photo, full order flow." },
  { id: "pitch", name: "Pitch", note: "Deep pitch green with chalk markings. Starting eleven energy." },
  { id: "gazette", name: "Gazette", note: "Newsprint front page, big headline, black and white photo." },
  { id: "iraq90", name: "Iraq '90 drop", note: "Editorial drop page for the Iraq '90 V2 jacket: slides, close-ups, size guide, one-hour timer." },
  { id: "vault", name: "Vault", note: "Black with a thin gold frame. Quiet, numbered, very exclusive." },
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

export const isOfferDesign = (v: unknown): v is OfferDesign => OFFER_DESIGNS.some((d) => d.id === v);
