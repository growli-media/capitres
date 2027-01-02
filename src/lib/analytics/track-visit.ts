import { analyticsRejected } from "./consent";

/** First-party visit beacon — separate from src/lib/analytics/track.ts
 * (which fires GA4/Meta Pixel events). No "server-only": called directly
 * from client components.
 *
 * Every thing a visitor can do is one event. `detail` carries the small extra fact (which button, how many seconds,
 * how far they scrolled, which form). Never put typed values (names, phones, emails) in `detail`. */
export const VISIT_EVENT_TYPES = [
  "page_view", // opened a page
  "product_view", // opened a product page
  "add_to_cart", // added a product to the cart
  "remove_from_cart", // took a product out of the cart
  "cart_open", // opened the cart drawer
  "click", // tapped a button or link (detail = its label)
  "scroll", // scrolled down a page (detail = 25, 50, 75 or 100 percent)
  "leave", // left or hid a page (detail = seconds actually spent on it)
  "form_submit", // sent a form (detail = which one: newsletter, contact, review, checkout)
  "checkout_submit", // pressed the pay / place order button
  "search", // searched the shop (detail = the search words)
  "popup_shown", // the signup popup appeared
  "popup_closed", // the visitor closed the popup
  "popup_signup", // the visitor signed up through the popup
] as const;
export type VisitEventType = (typeof VISIT_EVENT_TYPES)[number];

/** Pages that must never be recorded: private links and the like. Matches /en/o, /ar/o/x, /ku/pre-order... */
export const PRIVATE_PATH_RE = /^\/(en|ar|ku)\/(o|pre-order)(\/|$)/;
export const isPrivatePath = (p: string | null | undefined) => !!p && PRIVATE_PATH_RE.test(p.split("?")[0]);

export function trackVisitEvent(type: VisitEventType, opts: { path?: string; productSlug?: string; detail?: string } = {}) {
  if (typeof window === "undefined" || analyticsRejected()) return;
  const path = opts.path ?? window.location.pathname;
  if (isPrivatePath(path)) return;
  const params = new URLSearchParams(window.location.search);
  fetch("/api/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type,
      path,
      productSlug: opts.productSlug,
      detail: opts.detail,
      referrer: document.referrer || null,
      utmSource: params.get("utm_source"),
      utmMedium: params.get("utm_medium"),
      utmCampaign: params.get("utm_campaign"),
    }),
    keepalive: true,
  }).catch(() => {});
}
