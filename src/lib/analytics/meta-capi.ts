import "server-only";
import crypto from "node:crypto";
import { toE164 } from "@/lib/phone";
import { activePixel } from "@/lib/tracking/meta-pixel";
import type { AdTracking, Order } from "@/lib/orders/store";

const META_CAPI_ACCESS_TOKEN = process.env.META_CAPI_ACCESS_TOKEN;
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL;

function sha256(value: string): string {
  return crypto.createHash("sha256").update(value.trim().toLowerCase()).digest("hex");
}

/**
 * Server-side mirror of the browser Pixel's Purchase event, sent from the
 * Wayl webhook once payment actually confirms. This matters because
 * client-only Pixel tracking silently loses a meaningful share of
 * conversions to ad blockers and iOS's tracking restrictions — the
 * Conversions API reports the same purchase straight from our server,
 * which Meta then dedupes against the browser event via a shared
 * `event_id` (see `trackPurchase` in lib/analytics/track.ts).
 *
 * No-ops quietly if META_CAPI_ACCESS_TOKEN isn't configured, so this is
 * safe to call unconditionally.
 */
export async function sendMetaPurchaseEvent(order: Order): Promise<void> {
  if (!META_CAPI_ACCESS_TOKEN || order.adTracking?.optedOut) return;
  const pixel = await activePixel();
  if (!pixel) return;
  const META_PIXEL_ID = pixel.pixelId;

  const ad: AdTracking = order.adTracking ?? {};
  const c = order.customer;
  const userData: Record<string, unknown> = {};
  const norm = (v?: string) => (v ?? "").trim().toLowerCase();
  const one = (v?: string) => (norm(v) ? [sha256(norm(v))] : undefined);
  const set = (k: string, v: unknown) => { if (v) userData[k] = v; };
  if (c.phone) set("ph", [sha256(toE164(c.phone).replace("+", ""))]);
  set("em", c.email ? [sha256(c.email)] : undefined);
  set("fn", one(c.firstName ?? c.fullName?.split(" ")[0]));
  set("ln", one(c.lastName ?? c.fullName?.split(" ").slice(1).join(" ")));
  set("ct", one(norm(c.city).replace(/[^\p{L}\p{N}]/gu, "")));
  set("st", one(c.governorate ?? c.state));
  set("zp", one(c.zip));
  set("country", one(c.country));
  // The same visitor id our own analytics uses, so Meta can join their browsing to the order.
  set("external_id", order.visitorId ? [sha256(order.visitorId)] : [sha256(order.ref)]);
  if (ad.clientIp) userData.client_ip_address = ad.clientIp;
  if (ad.userAgent) userData.client_user_agent = ad.userAgent;
  if (ad.fbp) userData.fbp = ad.fbp;
  if (ad.fbc) userData.fbc = ad.fbc;

  const qty = order.lines.reduce((n, l) => n + l.qty, 0);
  const body = {
    ...(pixel.testCode ? { test_event_code: pixel.testCode } : {}),
    data: [
      {
        event_name: "Purchase",
        event_time: Math.floor(Date.parse(order.createdAt) / 1000) || Math.floor(Date.now() / 1000),
        event_id: `purchase-${order.ref}`,
        action_source: "website",
        event_source_url: SITE_URL
          ? `${SITE_URL}/${order.locale}/checkout/confirmation?ref=${order.ref}`
          : undefined,
        user_data: userData,
        custom_data: {
          currency: "IQD",
          value: order.totals.total,
          order_id: order.ref,
          content_type: "product",
          content_ids: order.lines.map((l) => l.productSlug),
          content_name: order.lines.map((l) => l.title).join(", ").slice(0, 200),
          num_items: qty,
          contents: order.lines.map((l) => ({
            id: l.productSlug,
            quantity: l.qty,
            item_price: l.unitAmount,
            ...(l.size ? { size: l.size } : {}),
            ...(l.color ? { color: l.color } : {}),
          })),
          shipping_cost: order.totals.shipping,
          discount: order.totals.discount,
          ...(order.promoCode ? { promo_code: order.promoCode } : {}),
          payment_method: order.paymentMethod ?? (order.status === "CashOnDelivery" ? "cash-on-delivery" : "card"),
          delivery_country: c.country ?? "IQ",
          ...(order.shippingMethod ? { delivery_tier: order.shippingMethod } : {}),
          order_source: order.lines.some((l) => l.giftCard) ? "gift-card" : "website",
        },
      },
    ],
  };

  try {
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${META_PIXEL_ID}/events?access_token=${META_CAPI_ACCESS_TOKEN}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      },
    );
    if (!res.ok) {
      console.error("[meta-capi] send failed:", res.status, await res.text());
    }
  } catch (err) {
    console.error("[meta-capi] request error:", err);
  }
}
