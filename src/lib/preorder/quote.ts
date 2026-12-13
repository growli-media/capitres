/** Deposits are rounded to the nearest 250 IQD so the number is easy to pay. */
export const depositFor = (total: number, pct: number) => (pct <= 0 ? 0 : Math.min(total, Math.round((total * pct) / 100 / 250) * 250));

/** What a private offer costs. The page and the server use this same function, so the customer always sees exactly
 * what the server charges. `unit` is the public price per piece; `discount` is taken off each piece.
 * Inside Iraq delivery is always free for a pre-order. Outside Iraq it is the real GES Express quote (`shippingIntl`, in
 * IQD), exactly like the shop. Abroad there is no cash on delivery, so the whole total is paid now. Inside Iraq the
 * deposit is a share of the total and the rest is cash on delivery. */
export function quoteOffer(args: { unit: number; qty: number; discount: number; depositPct: number; region?: "IQ" | "INTL"; shippingIntl?: number }) {
  const subtotal = args.unit * args.qty;
  const discount = Math.min(subtotal, Math.max(0, args.discount * args.qty));
  const shipping = args.region === "INTL" ? Math.max(0, Math.round(args.shippingIntl ?? 0)) : 0;
  const total = subtotal - discount + shipping;
  const deposit = args.region === "INTL" ? total : depositFor(total, args.depositPct);
  return { subtotal, discount, shipping, total, deposit, rest: total - deposit };
}
