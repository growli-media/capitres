import { computeTotals } from "@/lib/commerce/config";

/** Deposits are rounded to the nearest 250 IQD so the number is easy to pay. */
export const depositFor = (total: number, pct: number) => (pct <= 0 ? 0 : Math.min(total, Math.round((total * pct) / 100 / 250) * 250));

/** What a private offer costs. The page and the server use this same function, so the customer always sees exactly
 * what the server charges. `unit` is the public price per piece; `discount` is taken off each piece. Delivery follows
 * the normal shop rule (5,000 IQD, free from 100,000 IQD). The deposit is a share of the full total, delivery included. */
export function quoteOffer(args: { unit: number; qty: number; discount: number; depositPct: number }) {
  const subtotal = args.unit * args.qty;
  const t = computeTotals(subtotal, { code: "PRIVATE", type: "fixed", value: args.discount * args.qty }, { physicalItems: true, region: "IQ" });
  const deposit = depositFor(t.total, args.depositPct);
  return { subtotal: t.subtotal, discount: t.discount, shipping: t.shipping, total: t.total, deposit, rest: t.total - deposit };
}
