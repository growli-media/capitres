import type { Currency, Money } from "@/lib/catalog/types";

/**
 * Deterministic money formatting (no Intl) so server and client output are
 * byte-identical across runtimes — avoids hydration mismatches.
 *
 * Digits are always Western/Latin numerals, in every locale — an explicit
 * store decision, not an oversight: Eastern Arabic-Indic numerals used to
 * appear for ar/ku, but customers found a mismatched digit style
 * confusing next to a Latin-numeral keyboard/receipt, so every locale now
 * renders the same digits and only the currency label changes.
 *
 * en  -> "IQD 65,000"
 * ar  -> "65,000 د.ع"
 * ku  -> "65,000 د.ع"
 */

/** Exchange rates (IQD per 1 USD / 1 EUR). The defaults below are only the starting values: the dashboard's
 * Exchange rates page saves the real ones, and the server and the browser load them into here (see src/lib/fx.ts
 * and FxInit). Used for the "≈" hints, for products with no admin-set price in that currency, and for turning an
 * international shipping price quoted in dollars into IQD at checkout. */
export interface Rates { usd: number; eur: number }
export const DEFAULT_RATES: Rates = { usd: 1310, eur: 1430 };
let RATES: Rates = { ...DEFAULT_RATES };

const sane = (n: unknown, min: number, max: number) => typeof n === "number" && Number.isFinite(n) && n >= min && n <= max;

/** Sets the live rates. Anything outside a sane range is ignored, so a bad value can never break prices. */
export function setRates(r: Partial<Rates> | null | undefined): void {
  if (!r) return;
  RATES = { usd: sane(r.usd, 500, 5000) ? (r.usd as number) : RATES.usd, eur: sane(r.eur, 500, 6000) ? (r.eur as number) : RATES.eur };
}
/** What a customer is actually charged (whole IQD) for one unit when they shop in USD or EUR: the displayed price
 * times the dashboard exchange rate, rounded to 250 IQD. Example: €50 at 2,000 IQD per € = 100,000 IQD. In IQD the
 * normal IQD price is used. Server and browser both use this so the hint, the cart and the payment link agree. */
export function chargeIqd(unitIqd: number, byCurrency: Record<Currency, number> | undefined, currency: Currency): number {
  if (currency === "IQD" || !byCurrency || !(byCurrency[currency] > 0)) return unitIqd;
  const rate = currency === "USD" ? RATES.usd : RATES.eur;
  return Math.max(250, Math.round(((byCurrency[currency] / 100) * rate) / 250) * 250);
}
export const getRates = (): Rates => ({ ...RATES });
export const iqdPerUsd = () => RATES.usd;
export const iqdPerEur = () => RATES.eur;

function group(n: number, separator: string): string {
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}

export function formatIQD(amount: number, locale: string): string {
  if (locale === "ar" || locale === "ku") {
    return `${group(amount, ",")} د.ع`;
  }
  return `IQD ${group(amount, ",")}`;
}

export function formatMoney(money: Money, locale: string): string {
  return formatIQD(money.amount, locale);
}

export function approxUsd(amount: number): string {
  return `$${group(Math.round(amount / RATES.usd), ",")}`;
}

/** Digits are always Western now (see the file-level note above) — this
 * stays a no-op passthrough rather than being removed so existing call
 * sites that thread a locale through don't need to change. */
export function localizeDigits(value: string | number, locale: string): string {
  void locale;
  return String(value);
}

/** Converts a whole-IQD amount into the given currency's minor unit (cents
 * for USD/EUR, unchanged for IQD). Used only for computed fallbacks/hints —
 * never for anything actually charged. */
export function convertFromIqd(amountIqd: number, currency: Currency): number {
  if (currency === "IQD") return amountIqd;
  const rate = currency === "USD" ? RATES.usd : RATES.eur;
  return Math.round((amountIqd / rate) * 100);
}

/** Formats a whole-IQD amount either as-is or converted to USD, for admin
 * views (revenue dashboard) that let staff switch the display currency.
 * Always the reference rate above — never anything actually charged. */
export function formatIqdAs(
  amountIqd: number,
  currency: "IQD" | "USD",
  locale: string,
): string {
  if (currency === "IQD") return formatIQD(amountIqd, locale);
  return formatCurrency(convertFromIqd(amountIqd, "USD"), "USD", locale);
}

/** amount is cents for USD/EUR, whole units for IQD. */
export function formatCurrency(
  amount: number,
  currency: Currency,
  locale: string,
): string {
  if (currency === "IQD") return formatIQD(amount, locale);
  const symbol = currency === "USD" ? "$" : "€";
  const cents = Math.abs(Math.round(amount));
  const whole = Math.floor(cents / 100);
  const frac = (cents % 100).toString().padStart(2, "0");
  const sign = amount < 0 ? "-" : "";
  return `${sign}${symbol}${group(whole, ",")}.${frac}`;
}
