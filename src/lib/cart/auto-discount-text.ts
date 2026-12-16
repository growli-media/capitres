import type { AutoDiscount } from "@/lib/commerce/config";

/** "31 December" in the page's language (Latin digits; Kurdish uses the Arabic month names the browser knows). */
export function autoDay(iso: string, locale: string): string {
  const tag = locale === "en" ? "en-GB" : "ar-u-nu-latn";
  return new Date(iso).toLocaleDateString(tag, { day: "numeric", month: "long", timeZone: "UTC" });
}

/** Values for the autoDelivery* messages. */
export function autoValues(d: AutoDiscount, locale: string) {
  return { percent: d.shippingPercent, qty: d.minQty ?? 0, hasEnd: d.endsAt ? "yes" : "no", date: d.endsAt ? autoDay(d.endsAt, locale) : "" };
}
