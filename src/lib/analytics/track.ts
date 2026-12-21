import { toE164 } from "@/lib/phone";
import { metaTrack, metaCustom, productParams, CURRENCY, type MetaItem } from "./meta";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

const GOOGLE_ADS_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;
const GOOGLE_ADS_PURCHASE_LABEL = process.env.NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_LABEL;

function gtag(...args: unknown[]) {
  if (typeof window !== "undefined" && typeof window.gtag === "function") {
    window.gtag(...args);
  }
}

/** Fired on every client-side route change — gtag's own auto pageview only
 * covers the first load, so SPA navigations need this to keep GA4 session
 * / time-on-page data accurate. */
export function pageview(url: string) {
  gtag("event", "page_view", { page_path: url });
}

export type TrackItem = MetaItem;

export function trackViewContent(item: TrackItem) {
  gtag("event", "view_item", {
    currency: "IQD",
    value: item.price,
    items: [{ item_id: item.slug, item_name: item.title, price: item.price }],
  });
  metaTrack("ViewContent", productParams([item], item.price));
}

export function trackAddToCart(item: TrackItem) {
  const qty = item.qty ?? 1;
  const value = item.price * qty;
  gtag("event", "add_to_cart", {
    currency: "IQD",
    value,
    items: [{ item_id: item.slug, item_name: item.title, price: item.price, quantity: qty }],
  });
  metaTrack("AddToCart", productParams([item], value));
}

export function trackInitiateCheckout(items: TrackItem[], total: number) {
  gtag("event", "begin_checkout", {
    currency: "IQD",
    value: total,
    items: items.map((i) => ({
      item_id: i.slug,
      item_name: i.title,
      price: i.price,
      quantity: i.qty ?? 1,
    })),
  });
  metaTrack("InitiateCheckout", productParams(items, total));
}

export interface TrackPurchase {
  ref: string;
  total: number;
  email?: string;
  phone?: string;
  items: TrackItem[];
}

export function trackPurchase(order: TrackPurchase) {
  // Google Ads Enhanced Conversions: gtag hashes email/phone client-side
  // before it ever leaves the browser — we just hand it the raw values.
  if (order.email || order.phone) {
    gtag("set", "user_data", {
      email: order.email,
      phone_number: order.phone ? toE164(order.phone) : undefined,
    });
  }

  gtag("event", "purchase", {
    transaction_id: order.ref,
    currency: "IQD",
    value: order.total,
    items: order.items.map((i) => ({
      item_id: i.slug,
      item_name: i.title,
      price: i.price,
      quantity: i.qty ?? 1,
    })),
  });

  if (GOOGLE_ADS_ID && GOOGLE_ADS_PURCHASE_LABEL) {
    gtag("event", "conversion", {
      send_to: `${GOOGLE_ADS_ID}/${GOOGLE_ADS_PURCHASE_LABEL}`,
      transaction_id: order.ref,
      currency: "IQD",
      value: order.total,
    });
  }

  // eventID must match the one the server sends via the Meta Conversions
  // API for this same order (see the Wayl webhook) — that's how Meta
  // dedupes a purchase seen from both the browser Pixel and the server.
  metaTrack(
    "Purchase",
    { ...productParams(order.items, order.total), order_id: order.ref },
    `purchase-${order.ref}`,
  );
}

/** Everything below is Meta-only: extra steps of the journey so the marketing team can see where people drop off. */

export function trackViewCart(items: TrackItem[], total: number) {
  if (items.length === 0) return;
  metaCustom("ViewCart", productParams(items, total));
}

export function trackRemoveFromCart(item: TrackItem) {
  metaCustom("RemoveFromCart", productParams([item], item.price * (item.qty ?? 1)));
}

export function trackApplyPromo(code: string, ok: boolean) {
  metaCustom(ok ? "PromoApplied" : "PromoRejected", { promo_code: code.trim().toUpperCase().slice(0, 40) });
}

/** Region (Iraq / outside Iraq) and delivery option chosen. */
export function trackAddShippingInfo(items: TrackItem[], total: number, info: { region: string; tier?: string; country?: string }) {
  metaCustom("AddShippingInfo", {
    ...productParams(items, total),
    delivery_region: info.region,
    ...(info.tier ? { delivery_tier: info.tier } : {}),
    ...(info.country ? { delivery_country: info.country } : {}),
  });
}

/** Payment method picked: "card" (Wayl) or "cod" (cash on delivery). */
export function trackAddPaymentInfo(items: TrackItem[], total: number, method: string) {
  metaTrack("AddPaymentInfo", { ...productParams(items, total), payment_method: method });
}

/** Someone left their details: newsletter, signup popup, pre-order form. */
export function trackLead(source: string, value?: number) {
  metaTrack("Lead", { content_name: source, content_category: source, ...(value ? { value, currency: CURRENCY } : {}) });
}

export function trackContact() {
  metaTrack("Contact", { content_name: "contact-form" });
}

export function trackViewCategory(kind: "collection" | "category" | "set" | "shop" | "gift-cards" | "pre-order", name: string) {
  metaCustom("ViewCategory", { content_type: "product_group", content_category: kind, content_name: name });
}

/** A client-side page change. The first load is already counted by the Pixel's own PageView. */
export function trackMetaPageView() {
  metaTrack("PageView");
}
