/** Commerce rules shared by the cart, checkout and policy pages. */

import type { Currency } from "@/lib/catalog/types";
import { convertFromIqd, iqdPerUsd } from "@/lib/money";

/**
 * Gift cards are off for now — the feature stays fully built (catalog
 * plumbing, checkout redemption, admin management) so it's a one-line flip
 * back on later. Flipping this to true re-exposes /gift-cards, its nav
 * links, its product listing, and its sitemap entries — nothing else needs
 * to change.
 */
export const GIFT_CARDS_ENABLED = false;

/** "gift-cards" is special everywhere (denominations instead of sizes,
 * links to /gift-cards) — kept here (not in the server-only catalog/
 * categories module) so client components can reference it safely. */
export const GIFT_CARD_CATEGORY = "gift-cards";

export const FREE_SHIPPING_THRESHOLD = 100_000; // IQD — domestic only, see computeTotals
export const SHIPPING_RATE_IQ = 5_000; // IQD — domestic
/** International is a flat $30 regardless of order value or destination
 * country — converted to IQD since that's what Wayl actually settles. */
export const SHIPPING_RATE_INTL_USD = 30;
/** In IQD at the current dashboard exchange rate. */
export const shippingRateIntl = () => Math.round(SHIPPING_RATE_INTL_USD * iqdPerUsd());

function shippingRateFor(region: "IQ" | "INTL"): number {
  return region === "INTL" ? shippingRateIntl() : SHIPPING_RATE_IQ;
}

export const GIFT_CARD_DENOMINATIONS = [25_000, 50_000, 100_000, 250_000];

/** Buy X (from a pool of products/categories) Get Y (from another pool) at
 * a % discount — see src/lib/commerce/bogo.ts's computeBogoDiscount() for
 * the actual allocation algorithm (checkout-only; there's no client-side
 * preview, see computeTotals/computeDisplayTotals below). Pools are a mix
 * of exact product slugs and/or whole category slugs. */
export interface BogoConfig {
  buyProductSlugs: string[];
  buyCategories: string[];
  getProductSlugs: string[];
  getCategories: string[];
  buyQty: number;
  getQty: number;
  /** 1–100; 100 = fully free. */
  getDiscountPercent: number;
}

/** Admin-managed via /admin/promo-codes (src/lib/admin/promo-codes.ts) —
 * resolved server-side by src/lib/promo-codes.ts's validatePromoCode(),
 * which also enforces the campaign date window, region, and max-uses limit
 * before a code ever reaches computeTotals()/computeDisplayTotals() below. */
export interface PromoCode {
  code: string;
  type: "percent" | "fixed" | "free-shipping" | "bogo";
  /** Percentage points for "percent"; a whole-IQD amount for "fixed".
   * Unused for "free-shipping"/"bogo". */
  value?: number;
  /** "fixed" only — admin-set explicit amounts in USD/EUR cents. Absent
   * for a currency means computeDisplayTotals falls back to
   * convertFromIqd(value, currency) instead, same override-else-fallback
   * pattern as priceByCurrencyOf() in
   * src/lib/catalog/providers/postgres.ts. */
  valueByCurrency?: { USD?: number; EUR?: number };
  /** Restricts the code to one shipping region; undefined/null = usable
   * from either. Orthogonal to `type`. */
  region?: "IQ" | "INTL" | null;
  /** "bogo" only. */
  bogo?: BogoConfig;
  /** Rules set in the dashboard. The code only does something while the cart meets them (a code that does not meet
   * them is accepted but changes nothing). Absent = no rule, so every older code behaves exactly as before. */
  minQty?: number;
  minSubtotal?: number;
  /** Share of the delivery price taken off (1–100). "free-shipping" codes without it mean 100 (free). Any other code
   * type can carry it too, in addition to its own discount. */
  shippingPercent?: number;
}

/** An automatic discount (Discounts section of the dashboard): no code, it applies by itself while its rules are met.
 * Only active ones (switched on, inside their dates) ever reach the totals. */
export interface AutoDiscount {
  id: string;
  name: string;
  /** null = both regions. */
  region: "IQ" | "INTL" | null;
  minQty?: number;
  minSubtotal?: number;
  /** Share of the delivery price taken off (1–100). */
  shippingPercent: number;
  /** Last valid moment (ISO), so the shop can say "until 31 December". */
  endsAt?: string;
}

/** The best running automatic discount that the cart already qualifies for (what is actually applied). */
export function matchAutoDiscount(
  autos: AutoDiscount[],
  ctx: { region: "IQ" | "INTL"; qty: number; subtotal: number },
): AutoDiscount | undefined {
  return autos
    .filter(
      (d) =>
        (!d.region || d.region === ctx.region) &&
        (!d.minQty || ctx.qty >= d.minQty) &&
        (!d.minSubtotal || ctx.subtotal >= d.minSubtotal),
    )
    .sort((a, b) => b.shippingPercent - a.shippingPercent)[0];
}

/** The best running automatic discount for a destination, whether or not the cart qualifies yet (used for the
 * "50% off delivery with 2 pieces" hint). */
export function offerAutoDiscount(autos: AutoDiscount[], region: "IQ" | "INTL"): AutoDiscount | undefined {
  return autos.filter((d) => !d.region || d.region === region).sort((a, b) => b.shippingPercent - a.shippingPercent)[0];
}

export interface Totals {
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  freeShipping: boolean;
  /** Set only when delivery is partly (not fully) discounted, e.g. 50 for half price delivery. */
  shippingOffPercent?: number;
}

export function computeTotals(
  subtotal: number,
  promo: PromoCode | undefined,
  options: {
    physicalItems: boolean;
    region?: "IQ" | "INTL";
    /** The BOGO discount amount, computed separately by
     * src/lib/commerce/bogo.ts's computeBogoDiscount() — checkout is the
     * only caller that ever passes this (it needs the full, server-priced
     * order lines, which this function doesn't have). Additive with the
     * percent/fixed formula below, though in practice only one of the two
     * is ever nonzero for a given promo since a code has exactly one type. */
    extraDiscount?: number;
    /** A real-time GES Express quote for the chosen destination + tier,
     * already converted to whole IQD (GES quotes in USD — see
     * IQD_PER_USD in src/lib/money.ts). Only meaningful for region
     * "INTL"; undefined falls back to the flat SHIPPING_RATE_INTL below
     * (used for the pre-selection preview, before a country/tier has
     * been chosen). */
    shippingAmountIntl?: number;
    /** Number of physical pieces in the cart — only needed for codes with a "minimum pieces" rule. */
    physicalQty?: number;
    /** Active automatic discounts (see AutoDiscount). */
    autoDiscounts?: AutoDiscount[];
  },
): Totals {
  // A code with rules (minimum pieces / minimum cart total) only works while the cart meets them.
  const ruleMet =
    !promo ||
    (((promo.minQty ?? 0) <= 0 || (options.physicalQty ?? 0) >= (promo.minQty ?? 0)) &&
      ((promo.minSubtotal ?? 0) <= 0 || subtotal >= (promo.minSubtotal ?? 0)));
  const active = ruleMet ? promo : undefined;
  const formulaDiscount =
    active?.type === "percent"
      ? Math.round((subtotal * (active.value ?? 0)) / 100)
      : active?.type === "fixed"
        ? Math.min(subtotal, active.value ?? 0)
        : 0;
  const discount = Math.min(subtotal, formulaDiscount + (ruleMet ? (options.extraDiscount ?? 0) : 0));
  const discounted = Math.max(0, subtotal - discount);
  const region = options.region ?? "IQ";
  const promoShipPct = active ? Math.min(100, Math.max(0, active.shippingPercent ?? (active.type === "free-shipping" ? 100 : 0))) : 0;
  // Automatic discounts: each one counts only while the cart meets its rules; the best delivery discount wins
  // (it never stacks on top of a code's delivery discount).
  const autoShipPct = options.physicalItems
    ? Math.max(
        0,
        ...(options.autoDiscounts ?? [])
          .filter(
            (d) =>
              (!d.region || d.region === region) &&
              (!d.minQty || (options.physicalQty ?? 0) >= d.minQty) &&
              (!d.minSubtotal || subtotal >= d.minSubtotal),
          )
          .map((d) => Math.min(100, d.shippingPercent)),
      )
    : 0;
  const shipPct = Math.max(promoShipPct, autoShipPct);
  const freeShipping =
    !options.physicalItems ||
    shipPct >= 100 ||
    // The order-value threshold is a domestic perk — international is
    // always priced by GES (or the flat fallback) below, no matter how
    // large the order is.
    (region === "IQ" && discounted >= FREE_SHIPPING_THRESHOLD);
  const baseShipping =
    region === "INTL" && options.shippingAmountIntl !== undefined ? options.shippingAmountIntl : shippingRateFor(region);
  const partial = !freeShipping && shipPct > 0;
  const shipping = freeShipping ? 0 : partial ? Math.round((baseShipping * (100 - shipPct)) / 100) : baseShipping;
  return {
    subtotal,
    discount,
    shipping,
    total: discounted + shipping,
    freeShipping,
    ...(partial ? { shippingOffPercent: shipPct } : {}),
  };
}

/**
 * Display-only equivalent of `totals` in another currency — never used for
 * anything actually charged (checkout always re-derives real IQD totals
 * via `computeTotals`). `displaySubtotal` should come from summing the
 * cart lines' own snapshotted per-currency prices (so it matches what was
 * shown on the product page), not a raw conversion of `totals.subtotal` —
 * but discount/shipping/free-shipping are IQD-threshold business rules, so
 * those reuse the *already-decided* outcome from `totals` (was a percent
 * discount applied? was shipping free?) rather than re-evaluating
 * thresholds against a foreign-currency number.
 */
export function computeDisplayTotals(
  totals: Totals,
  displaySubtotal: number,
  promo: PromoCode | undefined,
  currency: Currency,
  region?: "IQ" | "INTL",
  /** Same already-IQD GES quote passed to computeTotals — see its own
   * option doc. */
  shippingAmountIntl?: number,
): Totals {
  const discount =
    totals.discount === 0
      ? 0
      : promo?.type === "percent"
      ? Math.round((displaySubtotal * (promo.value ?? 0)) / 100)
      : promo?.type === "fixed"
        ? Math.min(
            displaySubtotal,
            currency === "IQD"
              ? (promo.value ?? 0)
              : (promo.valueByCurrency?.[currency] ?? convertFromIqd(promo.value ?? 0, currency)),
          )
        : 0;
  const shipping = totals.freeShipping
    ? 0
    : convertFromIqd(
        region === "INTL" && shippingAmountIntl !== undefined ? shippingAmountIntl : shippingRateFor(region ?? "IQ"),
        currency,
      ) * (totals.shippingOffPercent ? (100 - totals.shippingOffPercent) / 100 : 1);
  return {
    subtotal: displaySubtotal,
    discount,
    shipping,
    total: displaySubtotal - discount + shipping,
    freeShipping: totals.freeShipping,
    shippingOffPercent: totals.shippingOffPercent,
  };
}
