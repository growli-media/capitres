import type { Currency } from "@/lib/catalog/types";

/** Client-safe set ("bundle") types and price maths. A set is a list of existing products sold together
 * for one price the admin chooses, in all three currencies. Nothing here touches the database. */

export interface Loc { en: string; ar: string; ku: string }
export type Prices = Record<Currency, number>; // IQD whole dinar, USD/EUR in cents

export interface BundleLink { code: string; label: string; active: boolean }

export interface Bundle {
  id: string;
  name: Loc;
  /** Optional line under the name on the set page. */
  tagline: Loc;
  /** Optional cover picture (portrait 4:5, 1080x1350). Shown instead of the product photos. */
  cover: string | null;
  /** Write the title, % off and price line on the cover (for a text-free picture). */
  coverText: boolean;
  /** The picture is a cut-out of the people on a transparent background (PNG): shown centred and smaller on a plain panel. */
  coverCutout: boolean;
  /** Colour of that text: dark for light pictures, light for dark ones. */
  coverTone: "dark" | "light";
  slugs: string[];
  /** The set price: IQD whole, USD/EUR cents. */
  price: Prices;
  active: boolean;
  /** "public": anyone with the set page. "link": only people who open one of the private links below. */
  access: "public" | "link";
  links: BundleLink[];
  /** Optional popup on chosen product pages. */
  popup: { enabled: boolean; slugs: string[]; delaySec: number };
  /** Optional end date (ISO). After it the set closes by itself. */
  endsAt: string | null;
  removed?: boolean;
}

export const emptyLoc = (): Loc => ({ en: "", ar: "", ku: "" });

const str = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const int = (v: unknown, min: number, max: number, d: number) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : d;
};

/** Makes any saved or submitted value safe to use. */
export function cleanBundle(raw: Record<string, unknown>): Bundle {
  const loc = (v: unknown): Loc => {
    const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
    const en = str(o.en);
    return { en, ar: str(o.ar) || en, ku: str(o.ku) || en };
  };
  const slugs = Array.isArray(raw.slugs) ? [...new Set(raw.slugs.map((s) => str(s)).filter(Boolean))].slice(0, 8) : [];
  const p = (raw.price && typeof raw.price === "object" ? raw.price : {}) as Record<string, unknown>;
  const links = Array.isArray(raw.links)
    ? raw.links
        .map((l) => {
          const o = (l && typeof l === "object" ? l : {}) as Record<string, unknown>;
          return { code: str(o.code, 40).replace(/[^A-Za-z0-9_-]/g, ""), label: str(o.label, 60), active: o.active !== false };
        })
        .filter((l) => l.code)
        .slice(0, 30)
    : [];
  const pop = (raw.popup && typeof raw.popup === "object" ? raw.popup : {}) as Record<string, unknown>;
  const ends = typeof raw.endsAt === "string" && !Number.isNaN(Date.parse(raw.endsAt)) ? new Date(raw.endsAt).toISOString() : null;
  return {
    id: str(raw.id, 40).replace(/[^A-Za-z0-9_-]/g, ""),
    name: loc(raw.name),
    tagline: loc(raw.tagline),
    cover: typeof raw.cover === "string" && /^(https:\/\/|\/)/.test(raw.cover.trim()) ? raw.cover.trim().slice(0, 600) : null,
    coverText: raw.coverText !== false,
    coverCutout: raw.coverCutout === true,
    coverTone: raw.coverTone === "light" ? "light" : "dark",
    slugs,
    price: { IQD: int(p.IQD, 0, 100_000_000, 0), USD: int(p.USD, 0, 10_000_000, 0), EUR: int(p.EUR, 0, 10_000_000, 0) },
    active: raw.active !== false,
    access: raw.access === "link" ? "link" : "public",
    links,
    popup: {
      enabled: pop.enabled === true,
      slugs: Array.isArray(pop.slugs) ? [...new Set(pop.slugs.map((s) => str(s)).filter(Boolean))].slice(0, 60) : [],
      delaySec: int(pop.delaySec, 0, 600, 8),
    },
    endsAt: ends,
    removed: raw.removed === true ? true : undefined,
  };
}

/** Splits a total over items in proportion to their normal price, in whole units, so the parts add up exactly.
 * Server and browser both use this, so the cart and the payment always agree. */
export function allocate(total: number, weights: number[]): number[] {
  const n = weights.length;
  if (n === 0) return [];
  const sum = weights.reduce((a, b) => a + b, 0);
  const w = sum > 0 ? weights : weights.map(() => 1);
  const wsum = w.reduce((a, b) => a + b, 0);
  const out = w.map((x) => Math.floor((total * x) / wsum));
  let rest = total - out.reduce((a, b) => a + b, 0);
  const order = w.map((x, i) => [x, i] as const).sort((a, b) => b[0] - a[0]);
  for (let i = 0; rest > 0; i = (i + 1) % n, rest--) out[order[i][1]] += 1;
  return out;
}

/** Each item's share of the set price, per currency: shares[currency][itemIndex]. */
export function setShares(price: Prices, normal: Prices[]): Record<Currency, number[]> {
  const cur = (c: Currency) => allocate(price[c], normal.map((n) => n[c]));
  return { IQD: cur("IQD"), USD: cur("USD"), EUR: cur("EUR") };
}

/** The real (undiscounted) price of a product in each currency: its "was" price when it is on sale, otherwise its
 * normal price. A set compares itself against this, so a product that is already marked down counts at its real price.
 * A currency with no explicit "was" price is scaled from the IQD one so the three stay in step. */
export function realPrices(p: {
  price: number; byCurrency: Prices; compareAt?: number | null; compareAtByCurrency?: Partial<Prices>;
}): Prices {
  const was = p.compareAt && p.compareAt > p.price ? p.compareAt : null;
  const pick = (c: "USD" | "EUR") => {
    const explicit = p.compareAtByCurrency?.[c];
    if (explicit && explicit > p.byCurrency[c]) return explicit;
    return was ? Math.round((p.byCurrency[c] * was) / p.price) : p.byCurrency[c];
  };
  return { IQD: was ?? p.price, USD: pick("USD"), EUR: pick("EUR") };
}

export function sumPrices(list: Prices[]): Prices {
  return list.reduce((a, p) => ({ IQD: a.IQD + p.IQD, USD: a.USD + p.USD, EUR: a.EUR + p.EUR }), { IQD: 0, USD: 0, EUR: 0 });
}

/** What the customer saves, per currency, and as a percentage (worked out in IQD). */
export function savings(normal: Prices, price: Prices): { amount: Prices; percent: number } {
  const amount = { IQD: Math.max(0, normal.IQD - price.IQD), USD: Math.max(0, normal.USD - price.USD), EUR: Math.max(0, normal.EUR - price.EUR) };
  const percent = normal.IQD > 0 ? Math.round((amount.IQD / normal.IQD) * 100) : 0;
  return { amount, percent };
}

/** Is the set sellable right now (on, not removed, not past its end date)? */
export function bundleOpen(b: Bundle, now = Date.now()): boolean {
  if (!b.active || b.removed) return false;
  if (b.endsAt && Date.parse(b.endsAt) <= now) return false;
  return b.slugs.length >= 2 && b.price.IQD > 0;
}

/** Private-link sets need one of their active link codes. */
export function bundleAccess(b: Bundle, key: string | null | undefined): boolean {
  if (b.access === "public") return true;
  return !!key && b.links.some((l) => l.active && l.code === key);
}
