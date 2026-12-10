import type { CartLine } from "@/lib/cart/store";

/**
 * Shape-checks and whitelists cart lines coming from (or going back to) a
 * browser. The server cart is keyed to one visitor's own cookie, so this
 * is hygiene rather than a security boundary — prices in a cart are
 * display snapshots and checkout re-validates them regardless — but it
 * keeps junk and oversized payloads out of the database.
 * Returns null if the payload isn't a usable cart.
 */

const MAX_LINES = 50;
const LOCALES = ["en", "ar", "ku"] as const;
const CURRENCIES = ["IQD", "USD", "EUR"] as const;

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown, max = 500): v is string => typeof v === "string" && v.length <= max;
const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;

function localized(v: unknown): CartLine["title"] | null {
  if (!isObj(v)) return null;
  const out: Record<string, string> = {};
  for (const l of LOCALES) {
    const s = v[l];
    if (!str(s)) return null;
    out[l] = s;
  }
  return out as CartLine["title"];
}

function image(v: unknown): CartLine["image"] | null {
  if (!isObj(v)) return null;
  const alt = localized(v.alt);
  if (!alt) return null;
  let src: CartLine["image"]["src"];
  if (str(v.src, 2000)) {
    src = v.src;
  } else if (isObj(v.src) && str(v.src.src, 2000)) {
    // StaticImageData persisted through JSON.
    src = {
      src: v.src.src,
      width: num(v.src.width) ? v.src.width : 0,
      height: num(v.src.height) ? v.src.height : 0,
      ...(str(v.src.blurDataURL, 4000) ? { blurDataURL: v.src.blurDataURL } : {}),
    };
  } else {
    return null;
  }
  return { src, alt };
}

function line(raw: unknown): CartLine | null {
  if (!isObj(raw)) return null;
  const { key, productSlug, qty, unitAmount } = raw;
  if (!str(key, 200) || !str(productSlug, 200)) return null;
  if (typeof qty !== "number" || !Number.isInteger(qty) || qty < 1 || qty > 99) return null;
  if (!num(unitAmount)) return null;
  const title = localized(raw.title);
  const img = image(raw.image);
  if (!title || !img || !isObj(raw.unitAmountByCurrency)) return null;
  const byCurrency = {} as CartLine["unitAmountByCurrency"];
  for (const c of CURRENCIES) {
    const v = raw.unitAmountByCurrency[c];
    if (!num(v)) return null;
    byCurrency[c] = v;
  }

  const out: CartLine = { key, productSlug, qty, unitAmount, unitAmountByCurrency: byCurrency, title, image: img };
  if (str(raw.variantId, 200)) out.variantId = raw.variantId;
  if (str(raw.size, 50)) out.size = raw.size;
  if (str(raw.colorKey, 100)) out.colorKey = raw.colorKey;
  const colorName = localized(raw.colorName);
  if (colorName) out.colorName = colorName;
  if (isObj(raw.bundle)) {
    const b = raw.bundle;
    const name = localized(b.name);
    if (str(b.id, 60) && str(b.group, 120) && name) {
      out.bundle = { id: b.id, group: b.group, name, ...(str(b.key, 60) && b.key ? { key: b.key } : {}) };
    } else {
      return null;
    }
  }
  if (isObj(raw.giftCard)) {
    const g = raw.giftCard;
    if (
      num(g.denomination) &&
      str(g.recipientEmail, 320) &&
      str(g.recipientName, 200) &&
      str(g.senderName, 200) &&
      str(g.message, 2000)
    ) {
      out.giftCard = {
        denomination: g.denomination,
        recipientEmail: g.recipientEmail,
        recipientName: g.recipientName,
        senderName: g.senderName,
        message: g.message,
      };
    } else {
      return null;
    }
  }
  return out;
}

export function sanitizeCartLines(raw: unknown): CartLine[] | null {
  if (!Array.isArray(raw) || raw.length > MAX_LINES) return null;
  const out: CartLine[] = [];
  for (const r of raw) {
    const l = line(r);
    if (!l) return null;
    out.push(l);
  }
  return out;
}
