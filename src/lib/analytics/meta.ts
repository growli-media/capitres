/** Browser side of the Meta Pixel. Every call is a quiet no-op when the Pixel is off or blocked. */
import { toE164 } from "@/lib/phone";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    __capitresPixelId?: string;
  }
}

export interface MetaItem {
  slug: string;
  title: string;
  price: number;
  qty?: number;
  category?: string;
  size?: string;
  color?: string;
}

function fbq(...args: unknown[]) {
  if (typeof window !== "undefined" && typeof window.fbq === "function") window.fbq(...args);
}

export const CURRENCY = "IQD";

/** The standard product fields Meta uses to tell products apart (catalog ads, breakdowns, audiences). */
export function productParams(items: MetaItem[], value: number) {
  const qty = items.reduce((n, i) => n + (i.qty ?? 1), 0);
  const cats = [...new Set(items.map((i) => i.category).filter(Boolean))] as string[];
  return {
    content_type: "product",
    content_ids: items.map((i) => i.slug),
    content_name: items.map((i) => i.title).join(", ").slice(0, 200),
    ...(cats.length ? { content_category: cats.join(", ") } : {}),
    contents: items.map((i) => ({
      id: i.slug,
      quantity: i.qty ?? 1,
      item_price: i.price,
      ...(i.size ? { size: i.size } : {}),
      ...(i.color ? { color: i.color } : {}),
    })),
    num_items: qty,
    value,
    currency: CURRENCY,
  };
}

export function metaTrack(event: string, params?: Record<string, unknown>, eventId?: string) {
  fbq("track", event, params ?? {}, eventId ? { eventID: eventId } : undefined);
}

/** For our own event names (ViewCategory, ViewCart, RemoveFromCart…). They show under Custom events in Events Manager. */
export function metaCustom(event: string, params?: Record<string, unknown>) {
  fbq("trackCustom", event, params ?? {});
}

const clean = (v?: string) => (v ?? "").trim().toLowerCase();

/** Advanced matching: tell Meta who this visitor is (it hashes the values in the browser before sending),
 * so events from phone and desktop match the same person. Only called once the customer typed their details. */
export function metaIdentify(u: { email?: string; phone?: string; firstName?: string; lastName?: string; city?: string; country?: string; zip?: string }) {
  const id = typeof window !== "undefined" ? window.__capitresPixelId : undefined;
  if (!id) return;
  const data: Record<string, string> = {};
  if (u.email && /^\S+@\S+\.\S+$/.test(u.email.trim())) data.em = clean(u.email);
  if (u.phone) {
    try {
      const p = toE164(u.phone).replace(/\D/g, "");
      if (p.length >= 7) data.ph = p;
    } catch {}
  }
  if (u.firstName) data.fn = clean(u.firstName);
  if (u.lastName) data.ln = clean(u.lastName);
  if (u.city) data.ct = clean(u.city).replace(/[^\p{L}\p{N}]/gu, "");
  if (u.country) data.country = clean(u.country);
  if (u.zip) data.zp = clean(u.zip);
  if (Object.keys(data).length === 0) return;
  fbq("init", id, data);
}
