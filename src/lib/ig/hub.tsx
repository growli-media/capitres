import {
  Crown,
  Envelope,
  FlagBanner,
  Gift,
  Handbag,
  Heart,
  InstagramLogo,
  Lightning,
  LinkSimple,
  MapPin,
  Percent,
  Phone,
  Ruler,
  SnapchatLogo,
  SoccerBall,
  Sparkle,
  Star,
  Storefront,
  Ticket,
  TiktokLogo,
  Trophy,
  Truck,
  TShirt,
  WhatsappLogo,
  YoutubeLogo,
  FacebookLogo,
  ShoppingBag,
} from "@phosphor-icons/react/dist/ssr";

/** Built-in symbols for the Instagram hub buttons. "brand" is the Capitres mark itself (an image, not a glyph);
 * "custom" is an uploaded image (editor preview only). */
export const HUB_ICONS = {
  ShoppingBag,
  Handbag,
  TShirt,
  Storefront,
  Percent,
  Ticket,
  Gift,
  Crown,
  Star,
  Sparkle,
  Lightning,
  Heart,
  SoccerBall,
  Trophy,
  FlagBanner,
  Ruler,
  Truck,
  MapPin,
  Phone,
  Envelope,
  WhatsappLogo,
  InstagramLogo,
  TiktokLogo,
  SnapchatLogo,
  YoutubeLogo,
  FacebookLogo,
  LinkSimple,
} as const;
export type HubIconKey = keyof typeof HUB_ICONS | "brand" | "custom";

export const HUB_LANGS = ["en", "ar", "ku"] as const;
export type HubLang = (typeof HUB_LANGS)[number];
export const HUB_LANG_LABEL: Record<HubLang, string> = { en: "EN", ar: "عربي", ku: "کوردی" };

export type HubLink = {
  id: string;
  icon: HubIconKey;
  /** Data URL of an uploaded symbol (editor preview only). */
  customImage?: string;
  href: string;
  primary: boolean;
  hidden: boolean;
  title: Record<HubLang, string>;
  text: Record<HubLang, string>;
};

const L = (en: string, ar: string, ku: string) => ({ en, ar, ku });

export const HUB_TAGLINE = L(
  "Fashion Inspired by Football",
  "أزياء مستوحاة من كرة القدم",
  "مۆدێل لە فوتبۆڵەوە وەرگیراوە",
);

export const HUB_LINKS: HubLink[] = [
  { id: "shop", icon: "ShoppingBag", href: "/shop", primary: true, hidden: false, title: L("Shop the collection", "تسوق المجموعة", "کۆمەڵەکە بکڕە"), text: L("New arrivals, jerseys and tees", "وصل حديثاً: قمصان وتيشيرتات", "نوێترینەکان: فانیلە و تیشێرت") },
  { id: "member", icon: "Percent", href: "/", primary: false, hidden: false, title: L("10% off for members", "خصم 10٪ للأعضاء", "٪١٠ داشکاندن بۆ ئەندامان"), text: L("Join the Capitres club", "انضم إلى نادي كابيترس", "بەشداربە لە کلوبی کاپیترەس") },
  { id: "size", icon: "Ruler", href: "/size-guide", primary: false, hidden: false, title: L("Size guide", "دليل المقاسات", "ڕێنمایی قەبارە"), text: L("Find your perfect fit", "اعثر على مقاسك المثالي", "قەبارەی گونجاو بدۆزەرەوە") },
  { id: "wa", icon: "WhatsappLogo", href: "https://wa.me/9647000000000", primary: false, hidden: false, title: L("Chat on WhatsApp", "تواصل عبر واتساب", "لە واتساپ قسە بکە"), text: L("Sizes, orders, anything", "المقاسات والطلبات", "قەبارە و داواکاری") },
  { id: "ship", icon: "Truck", href: "/shipping-returns", primary: false, hidden: false, title: L("Delivery & returns", "التوصيل والإرجاع", "گەیاندن و گەڕاندنەوە"), text: L("Across Iraq and worldwide", "داخل العراق وحول العالم", "لە عێراق و جیهان") },
];
