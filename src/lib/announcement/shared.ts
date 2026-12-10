/** Client-safe announcement bar settings. One bar for the whole site; the dashboard decides what it says,
 * how it looks, where it shows, where it links and (optionally) a countdown in Baghdad time. */

export interface Loc { en: string; ar: string; ku: string }

export interface AnnouncementPages {
  home: boolean;
  shop: boolean;
  collections: boolean;
  products: boolean;
  sets: boolean;
  other: boolean;
}

export interface Announcement {
  enabled: boolean;
  text: Loc;
  /** Extra words after the text, in their own colour (for example "-20% off"). */
  accent: Loc;
  bg: string;
  color: string;
  accentColor: string;
  /** Baghdad wall-clock time "YYYY-MM-DDTHH:mm" (Baghdad is UTC+3 all year). Empty = no countdown. */
  countdownLocal: string;
  linkType: "none" | "product" | "set" | "url";
  /** product slug, set id, or a full link (https://… or /path). */
  linkValue: string;
  pages: AnnouncementPages;
}

export const DEFAULT_ANNOUNCEMENT: Announcement = {
  enabled: false,
  text: { en: "", ar: "", ku: "" },
  accent: { en: "", ar: "", ku: "" },
  bg: "#000000",
  color: "#ffffff",
  accentColor: "#ff3b30",
  countdownLocal: "",
  linkType: "none",
  linkValue: "",
  // Never on the home page unless the dashboard turns it on.
  pages: { home: false, shop: true, collections: true, products: true, sets: true, other: false },
};

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const colour = (v: unknown, d: string) => (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v.trim()) ? v.trim() : d);
const bool = (v: unknown, d: boolean) => (typeof v === "boolean" ? v : d);

export function cleanAnnouncement(raw: Record<string, unknown> | null | undefined): Announcement {
  const r = raw ?? {};
  const loc = (v: unknown, max: number): Loc => {
    const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
    const en = str(o.en, max);
    return { en, ar: str(o.ar, max) || en, ku: str(o.ku, max) || en };
  };
  const pg = (r.pages && typeof r.pages === "object" ? r.pages : {}) as Record<string, unknown>;
  const d = DEFAULT_ANNOUNCEMENT.pages;
  const local = str(r.countdownLocal, 16);
  const linkType = ["none", "product", "set", "url"].includes(r.linkType as string) ? (r.linkType as Announcement["linkType"]) : "none";
  let linkValue = str(r.linkValue, 300);
  // Only ever a site path or an https link, never a script.
  if (linkType === "url" && !/^(https:\/\/|\/)/i.test(linkValue)) linkValue = "";
  return {
    enabled: r.enabled === true,
    text: loc(r.text, 140),
    accent: loc(r.accent, 60),
    bg: colour(r.bg, DEFAULT_ANNOUNCEMENT.bg),
    color: colour(r.color, DEFAULT_ANNOUNCEMENT.color),
    accentColor: colour(r.accentColor, DEFAULT_ANNOUNCEMENT.accentColor),
    countdownLocal: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local) ? local : "",
    linkType,
    linkValue,
    pages: {
      home: bool(pg.home, d.home), shop: bool(pg.shop, d.shop), collections: bool(pg.collections, d.collections),
      products: bool(pg.products, d.products), sets: bool(pg.sets, d.sets), other: bool(pg.other, d.other),
    },
  };
}

/** The moment the countdown ends, as a real timestamp (Baghdad = UTC+3). */
export function countdownEndMs(a: Pick<Announcement, "countdownLocal">): number | null {
  if (!a.countdownLocal) return null;
  const t = Date.parse(`${a.countdownLocal}:00+03:00`);
  return Number.isNaN(t) ? null : t;
}

/** Which kind of page a path is, to decide whether the bar shows there. */
export function pageGroup(path: string): keyof AnnouncementPages {
  const rest = path.replace(/^\/(en|ar|ku)(?=\/|$)/, "") || "/";
  if (rest === "/") return "home";
  if (/^\/shop(\/|$)/.test(rest)) return "shop";
  if (/^\/collections(\/|$)/.test(rest)) return "collections";
  if (/^\/products(\/|$)/.test(rest)) return "products";
  if (/^\/sets(\/|$)/.test(rest)) return "sets";
  return "other";
}
