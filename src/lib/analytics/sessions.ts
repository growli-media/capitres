/** Turns the raw visit log (one visitor, many timestamped events) into SESSIONS and journeys. Pure functions, no I/O,
 * so the same code builds the real page and the sample page. A new session starts after 30 minutes of silence. */

export type RawEvent = { type: "page_view" | "product_view" | "add_to_cart"; path: string | null; productSlug: string | null; at: string };
export type RawVisit = {
  id: string; referrerSource: "direct" | "organic_search" | "social" | "referral"; referrerHost: string | null;
  utmSource: string | null; landingPath: string; country: string | null; city: string | null; userAgent: string | null;
};
export type RawOrder = { ref: string; visitorId: string; at: string; status: string };

export type StepKind = "landing" | "page" | "product" | "cart" | "order";
export type Step = { kind: StepKind; label: string; path: string | null; offsetMs: number; dwellMs: number | null };
export type Session = {
  id: string; start: string; durationMs: number; source: string; sourceKind: "instagram" | "social" | "search" | "direct" | "referral" | "returning";
  where: string; device: "Mobile" | "Desktop"; steps: Step[]; pages: number; products: string[]; addedToCart: boolean; orderRef: string | null; returning: boolean;
};

export const SESSION_GAP_MS = 30 * 60 * 1000;

const stripLocale = (p: string) => p.replace(/^\/(en|ar|ku)(?=\/|$)/, "") || "/";
const pretty = (slug: string) => slug.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

export function labelPath(path: string | null): string {
  const p = stripLocale((path ?? "/").split("?")[0]);
  if (p === "/") return "Home";
  const seg = p.split("/").filter(Boolean);
  const names: Record<string, string> = { shop: "Shop all", collections: "Collections", blog: "Journal", about: "Our story", contact: "Contact", checkout: "Checkout", "size-guide": "Size guide", "shipping-returns": "Shipping & returns", "gift-cards": "Gift cards", ig: "Instagram link page", "pre-order": "Private pre-order" };
  if (seg[0] === "products" && seg[1]) return pretty(seg[1]);
  if (seg[0] === "collections" && seg[1]) return `Collection: ${pretty(seg[1])}`;
  if (seg[0] === "blog" && seg[1]) return `Journal: ${pretty(seg[1])}`;
  return names[seg[0]] ?? "/" + seg.join("/");
}

export function sourceOf(v: RawVisit): { label: string; kind: Session["sourceKind"] } {
  const hay = `${v.referrerHost ?? ""} ${v.utmSource ?? ""}`.toLowerCase();
  if (hay.includes("instagram") || hay === " ig" || hay.includes("ig ")) return { label: "Instagram", kind: "instagram" };
  const socials: [string, string][] = [["facebook", "Facebook"], ["fb.", "Facebook"], ["tiktok", "TikTok"], ["snapchat", "Snapchat"], ["whatsapp", "WhatsApp"], ["wa.me", "WhatsApp"], ["t.co", "X"], ["twitter", "X"], ["telegram", "Telegram"], ["t.me", "Telegram"]];
  for (const [k, l] of socials) if (hay.includes(k)) return { label: l, kind: "social" };
  if (v.referrerSource === "social") return { label: v.referrerHost || "Social", kind: "social" };
  if (v.referrerSource === "organic_search") return { label: v.referrerHost ? `Search (${v.referrerHost})` : "Search", kind: "search" };
  if (v.referrerSource === "referral") return { label: v.referrerHost || "Other site", kind: "referral" };
  return { label: "Direct", kind: "direct" };
}

const deviceOf = (ua: string | null): Session["device"] => (ua && /mobile|android|iphone|ipad/i.test(ua) ? "Mobile" : "Desktop");

export function buildSessions(events: Record<string, RawEvent[]>, visits: Record<string, RawVisit>, orders: RawOrder[]): Session[] {
  const out: Session[] = [];
  for (const [vid, raw] of Object.entries(events)) {
    const visit = visits[vid];
    if (!visit) continue;
    const evs = [...raw].sort((a, b) => +new Date(a.at) - +new Date(b.at));
    // Drop the page_view that is just the twin of a product_view for the same page.
    const clean = evs.filter((e, i) => !(e.type === "page_view" && evs[i + 1]?.type === "product_view" && evs[i + 1].path === e.path && +new Date(evs[i + 1].at) - +new Date(e.at) < 5000));
    const groups: RawEvent[][] = [];
    for (const e of clean) {
      const g = groups[groups.length - 1];
      if (g && +new Date(e.at) - +new Date(g[g.length - 1].at) <= SESSION_GAP_MS) g.push(e);
      else groups.push([e]);
    }
    groups.forEach((g, idx) => {
      const t0 = +new Date(g[0].at);
      const src = idx === 0 ? sourceOf(visit) : { label: "Returning visitor", kind: "returning" as const };
      const steps: Step[] = g.map((e, i) => {
        const nextAt = g[i + 1] ? +new Date(g[i + 1].at) : null;
        const kind: StepKind = e.type === "add_to_cart" ? "cart" : e.type === "product_view" ? "product" : i === 0 ? "landing" : "page";
        const label = e.type === "add_to_cart" ? `Added ${pretty(e.productSlug ?? "item")} to cart` : e.type === "product_view" ? `Viewed ${pretty(e.productSlug ?? "product")}` : labelPath(e.path);
        return { kind, label, path: e.path, offsetMs: +new Date(e.at) - t0, dwellMs: nextAt ? nextAt - +new Date(e.at) : null };
      });
      const end = +new Date(g[g.length - 1].at);
      const order = orders.find((o) => o.visitorId === vid && +new Date(o.at) >= t0 && +new Date(o.at) <= end + 60 * 60 * 1000) ?? null;
      if (order) steps.push({ kind: "order", label: `Placed order ${order.ref}`, path: null, offsetMs: Math.max(+new Date(order.at) - t0, steps[steps.length - 1].offsetMs), dwellMs: null });
      const products = [...new Set(g.filter((e) => e.type === "product_view" && e.productSlug).map((e) => pretty(e.productSlug as string)))];
      out.push({
        id: `${vid}-${idx}`, start: g[0].at, durationMs: Math.max(end - t0, order ? +new Date(order.at) - t0 : 0), source: src.label, sourceKind: src.kind,
        where: [visit.city, visit.country].filter(Boolean).join(", ") || "Unknown", device: deviceOf(visit.userAgent), steps,
        pages: g.filter((e) => e.type !== "add_to_cart").length, products, addedToCart: g.some((e) => e.type === "add_to_cart"), orderRef: order?.ref ?? null, returning: idx > 0,
      });
    });
  }
  return out.sort((a, b) => +new Date(b.start) - +new Date(a.start));
}

export function fmtDuration(ms: number | null): string {
  if (ms === null) return "last page";
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return r ? `${m}m ${r}s` : `${m}m`;
}

export function summarize(sessions: Session[]) {
  const n = sessions.length || 1;
  const withProduct = sessions.filter((s) => s.products.length > 0).length;
  const cart = sessions.filter((s) => s.addedToCart).length;
  const bought = sessions.filter((s) => s.orderRef).length;
  const longEnough = sessions.filter((s) => s.pages > 1);
  return {
    total: sessions.length, withProduct, cart, bought,
    avgMs: sessions.reduce((a, s) => a + s.durationMs, 0) / n,
    avgPages: sessions.reduce((a, s) => a + s.pages, 0) / n,
    bounce: Math.round(((sessions.length - longEnough.length) / n) * 100),
  };
}
