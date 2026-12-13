export type OfferLang = "en" | "ar" | "ku";
export type OfferDesign = "classic" | "noir" | "atelier" | "matchday" | "stadium" | "poster" | "pitch" | "gazette" | "vault" | "iraq90" | "iraq90swipe";

export const OFFER_DESIGNS: { id: OfferDesign; name: string; note: string }[] = [
  { id: "classic", name: "Classic", note: "Like the website. Easiest to order: size, quantity, deposit, buy now." },
  { id: "noir", name: "Noir", note: "Black, full-bleed photo, one quiet line of type." },
  { id: "atelier", name: "Atelier", note: "Warm paper, arched photo, editorial layout." },
  { id: "matchday", name: "Matchday", note: "A match ticket with a barcode and a tear-off stub." },
  { id: "stadium", name: "Stadium", note: "Night navy, blurred photo, glass card with the full order flow." },
  { id: "poster", name: "Poster", note: "Matchday-poster blue, giant name, tilted photo, full order flow." },
  { id: "pitch", name: "Pitch", note: "Deep pitch green with chalk markings. Starting eleven energy." },
  { id: "gazette", name: "Gazette", note: "Newsprint front page, big headline, black and white photo." },
  { id: "iraq90", name: "Drop · slides", note: "Editorial drop page for any product: four slides with arrows, close-ups, details, one-hour timer." },
  { id: "iraq90swipe", name: "Drop · swipe up", note: "Same drop page, but the four pages swipe up one by one, like the homepage." },
  { id: "vault", name: "Vault", note: "Black with a thin gold frame. Quiet, numbered, very exclusive." },
];

/** What the private page needs to know about a product (already reduced to plain values). */
export type OfferProduct = {
  slug: string;
  title: Record<OfferLang, string>;
  image: string | null;
  /** All gallery photos (urls), first one is the main shot. */
  images?: string[];
  description?: Record<OfferLang, string>;
  details?: Record<OfferLang, string>[];
  /** Integer IQD. */
  price: number;
  compareAt: number | null;
  /** Sizes that still have stock. */
  sizes: string[];
  category: string;
  /** Not published in the shop: only sold through private links. */
  hidden?: boolean;
};

export const isOfferDesign = (v: unknown): v is OfferDesign => OFFER_DESIGNS.some((d) => d.id === v);
