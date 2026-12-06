import SessionsView from "../../sessions/SessionsView";
import { buildSessions, type RawEvent, type RawOrder, type RawVisit } from "@/lib/analytics/sessions";

const v = (id: string, o: Partial<RawVisit>): RawVisit => ({ id, referrerSource: "direct", referrerHost: null, utmSource: null, landingPath: "/", country: "IQ", city: "Erbil", userAgent: "iPhone Mobile", ...o });
const e = (at: string, type: RawEvent["type"], path: string | null, productSlug: string | null = null, detail: string | null = null): RawEvent => ({ at, type, path, productSlug, detail });

const visits: Record<string, RawVisit> = {
  a: v("a", { referrerSource: "social", referrerHost: "l.instagram.com", utmSource: "instagram", city: "Erbil" }),
  b: v("b", { referrerSource: "social", referrerHost: "l.instagram.com", city: "Baghdad" }),
  c: v("c", { referrerSource: "organic_search", referrerHost: "google.com", city: "Sulaymaniyah", userAgent: "Windows Desktop" }),
  d: v("d", { referrerSource: "direct", city: "Basra" }),
  f: v("f", { referrerSource: "social", referrerHost: "tiktok.com", city: "Duhok" }),
};
const events: Record<string, RawEvent[]> = {
  a: [
    e("2026-12-05T18:02:10Z", "page_view", "/en/ig"), e("2026-12-05T18:02:41Z", "page_view", "/en"), e("2026-12-05T18:03:20Z", "page_view", "/en/shop"),
    e("2026-12-05T18:03:30Z", "scroll", "/en/shop", null, "50"), e("2026-12-05T18:03:48Z", "click", "/en/shop", null, "Amo Baba → /en/products/amo-baba"), e("2026-12-05T18:03:58Z", "leave", "/en/shop", null, "38"),
    e("2026-12-05T18:04:05Z", "page_view", "/en/products/amo-baba"), e("2026-12-05T18:04:05Z", "product_view", "/en/products/amo-baba", "amo-baba"),
    e("2026-12-05T18:05:48Z", "add_to_cart", "/en/products/amo-baba", "amo-baba"), e("2026-12-05T18:05:55Z", "cart_open", "/en/products/amo-baba"), e("2026-12-05T18:06:30Z", "page_view", "/en/checkout"), e("2026-12-05T18:06:50Z", "form_submit", "/en/checkout", null, "checkout"), e("2026-12-05T18:06:55Z", "checkout_submit", "/en/checkout", null, "cash"),
  ],
  b: [e("2026-12-05T16:40:00Z", "page_view", "/en/products/iraq-70-tee"), e("2026-12-05T16:40:00Z", "product_view", "/en/products/iraq-70-tee", "iraq-70-tee"), e("2026-12-05T16:40:22Z", "page_view", "/en")],
  c: [
    e("2026-12-05T11:15:00Z", "page_view", "/en/collections/80s"), e("2026-12-05T11:16:10Z", "product_view", "/en/products/iraq-80s-heritage", "iraq-80s-heritage"),
    e("2026-12-05T11:18:40Z", "product_view", "/en/products/iraq-80s-heritage-tee", "iraq-80s-heritage-tee"), e("2026-12-05T11:20:05Z", "add_to_cart", "/en/products/iraq-80s-heritage-tee", "iraq-80s-heritage-tee"),
    e("2026-12-05T11:21:30Z", "page_view", "/en/shipping-returns"),
  ],
  d: [e("2026-12-04T20:10:00Z", "page_view", "/ar"), e("2026-12-04T20:10:50Z", "page_view", "/ar/shop"), e("2026-12-04T20:12:00Z", "product_view", "/ar/products/90s-jacket", "90s-jacket"), e("2026-12-04T20:13:30Z", "add_to_cart", "/ar/products/90s-jacket", "90s-jacket"), e("2026-12-04T20:15:00Z", "page_view", "/ar/checkout"),
    e("2026-12-05T09:30:00Z", "page_view", "/ar"), e("2026-12-05T09:30:40Z", "product_view", "/ar/products/90s-jacket", "90s-jacket")],
  f: [e("2026-12-05T14:00:00Z", "page_view", "/en"), e("2026-12-05T14:00:20Z", "page_view", "/en/size-guide"), e("2026-12-05T14:01:50Z", "page_view", "/en/products/iraq-40-jersey"), e("2026-12-05T14:01:50Z", "product_view", "/en/products/iraq-40-jersey", "iraq-40-jersey")],
};
const orders: RawOrder[] = [{ ref: "CAP-1042", visitorId: "a", at: "2026-12-05T18:08:10Z", status: "paid" }, { ref: "CAP-1039", visitorId: "d", at: "2026-12-04T20:19:00Z", status: "paid" }];

export default function DemoSessionsPage() {
  const sessions = buildSessions(events, visits, orders);
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Sessions</h1>
      <p className="mt-1 mb-6 max-w-3xl text-sm text-slate-500 dark:text-slate-400">The journey of each visit. Open one to see every step and how long it took.</p>
      <SessionsView sessions={sessions} sample />
    </div>
  );
}
