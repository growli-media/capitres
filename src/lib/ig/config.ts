import { HUB_ICONS, HUB_LANGS, HUB_LINKS, HUB_TAGLINE, type HubIconKey, type HubLang, type HubLink } from "./hub";

/** What the dashboard saves and the public /ig page shows. */
export type HubTheme = "dark" | "light";

export interface HubConfig {
  /** Dark (default) or light page. Set in the dashboard before saving. */
  theme: HubTheme;
  verified: boolean;
  tagline: Record<HubLang, string>;
  links: HubLink[];
}

export const DEFAULT_HUB: HubConfig = {
  theme: "dark",
  verified: true,
  tagline: { ...HUB_TAGLINE },
  links: HUB_LINKS.map((l) => ({ ...l })),
};

export const MAX_HUB_LINKS = 12;
/** Uploaded symbols are stored inside the page data, so they have to stay small. */
export const MAX_ICON_BYTES = 150_000;

const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const perLang = (v: unknown, max: number): Record<HubLang, string> => {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return { en: text(o.en, max), ar: text(o.ar, max), ku: text(o.ku, max) };
};

/** Only internal paths (starting with one slash) and https links. Anything else (javascript:, data:, http:) is dropped. */
export function safeHref(v: unknown): string {
  const s = text(v, 500).trim();
  if (/^\/(?!\/)/.test(s) || /^https:\/\/[^\s]+$/i.test(s)) return s;
  return "/";
}

/** Turns anything stored or submitted into a safe config. */
export function cleanHubConfig(raw: unknown): HubConfig {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const links = (Array.isArray(r.links) ? r.links : []).slice(0, MAX_HUB_LINKS).map((x, i): HubLink => {
    const l = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
    const icon: HubIconKey = l.icon === "brand" || l.icon === "custom" || (typeof l.icon === "string" && l.icon in HUB_ICONS) ? (l.icon as HubIconKey) : "LinkSimple";
    const img = typeof l.customImage === "string" && /^data:image\/(png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(l.customImage) && l.customImage.length <= MAX_ICON_BYTES * 1.4 ? l.customImage : undefined;
    return {
      id: text(l.id, 20).replace(/[^a-zA-Z0-9_-]/g, "") || `l${i}`,
      icon: icon === "custom" && !img ? "LinkSimple" : icon,
      customImage: icon === "custom" ? img : undefined,
      href: safeHref(l.href),
      primary: l.primary === true,
      hidden: l.hidden === true,
      title: perLang(l.title, 60),
      text: perLang(l.text, 90),
    };
  });
  let seen = false;
  for (const l of links) { if (l.primary && seen) l.primary = false; if (l.primary) seen = true; }
  return {
    theme: r.theme === "light" ? "light" : "dark",
    verified: r.verified !== false,
    tagline: perLang(r.tagline, 90),
    links,
  };
}

export { HUB_LANGS };

/** Every colour of the hub page for each theme, shared by the live page and the dashboard preview. */
export const HUB_THEMES: Record<HubTheme, {
  bg: string; page: string; logo: string; pill: string; langOn: string; langOff: string; tag: string;
  card: string; primary: string; iconPrimary: string; icon: string; textPrimary: string; text: string;
}> = {
  dark: {
    bg: "#0b0a09", page: "bg-[#0b0a09] text-white", logo: "/brand/logo-white.svg",
    pill: "border-white/15 bg-white/5", langOn: "bg-white text-[#0b0a09]", langOff: "text-white/70 hover:text-white", tag: "text-white/60",
    card: "border-white/15 bg-white/[0.06] text-white backdrop-blur-md hover:bg-white/10", primary: "border-white bg-white text-[#0b0a09]",
    iconPrimary: "bg-[#0b0a09] text-white", icon: "bg-white/10", textPrimary: "text-[#0b0a09]/60", text: "text-white/55",
  },
  light: {
    bg: "#f4f3ef", page: "bg-[#f4f3ef] text-[#0a0a0a]", logo: "/brand/logo-black.svg",
    pill: "border-black/15 bg-black/5", langOn: "bg-[#0a0a0a] text-[#f4f3ef]", langOff: "text-black/60 hover:text-black", tag: "text-black/60",
    card: "border-black/15 bg-white text-[#0a0a0a] hover:bg-white/70", primary: "border-[#0a0a0a] bg-[#0a0a0a] text-[#f4f3ef]",
    iconPrimary: "bg-[#f4f3ef] text-[#0a0a0a]", icon: "bg-black/[0.07]", textPrimary: "text-[#f4f3ef]/65", text: "text-black/55",
  },
};
