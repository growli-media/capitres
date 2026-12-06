import {
  ChartLineUp,
  CurrencyCircleDollar,
  Envelope,
  FileText,
  GlobeHemisphereWest,
  InstagramLogo,
  LinkSimple,
  Newspaper,
  NotePencil,
  Percent,
  Receipt,
  ShoppingCartSimple,
  Stack,
  Star,
  Tag,
  TShirt,
  UsersThree,
} from "@phosphor-icons/react";
import type { AccessLevel } from "@/lib/admin/permissions";

/** Top-bar categories. Clicking one shows only its pages in the slim side
 * rail (same pattern as the Hussam dashboard). */
export const NAV_GROUPS = [
  { id: "overview", label: "Overview" },
  { id: "sales", label: "Sales" },
  { id: "catalog", label: "Catalog" },
  { id: "growth", label: "Growth" },
  { id: "site", label: "Site & team" },
] as const;

export type NavGroupId = (typeof NAV_GROUPS)[number]["id"];

/** `permission: null` = always visible (see the permission model in
 * src/lib/admin/permissions). A group whose pages are all hidden for the
 * signed-in member is dropped from the top bar. */
export const NAV_ITEMS: ReadonlyArray<{
  href: string;
  label: string;
  icon: React.ComponentType<{ size?: number; weight?: "regular" | "fill"; "aria-hidden"?: boolean | "true" }>;
  exact: boolean;
  permission: string | null;
  group: NavGroupId;
  tag?: string;
}> = [
  { href: "/admin", label: "Dashboard", icon: ChartLineUp, exact: true, permission: null, group: "overview" },
  { href: "/admin/analytics", label: "Analytics", icon: GlobeHemisphereWest, exact: false, permission: "analytics", group: "overview" },
  { href: "/admin/revenue", label: "Revenue", icon: CurrencyCircleDollar, exact: false, permission: "revenue", group: "overview" },
  { href: "/admin/orders", label: "Orders", icon: Receipt, exact: false, permission: "orders", group: "sales" },
  { href: "/admin/abandoned", label: "Abandoned carts", icon: ShoppingCartSimple, exact: false, permission: "abandoned_carts", group: "sales" },
  { href: "/admin/reviews", label: "Reviews", icon: Star, exact: false, permission: "reviews", group: "sales" },
  { href: "/admin/messages", label: "Messages", icon: Envelope, exact: false, permission: "contact_messages", group: "sales" },
  { href: "/admin/products", label: "Products", icon: TShirt, exact: false, permission: "products", group: "catalog" },
  { href: "/admin/collections", label: "Collections", icon: Stack, exact: false, permission: "collections", group: "catalog" },
  { href: "/admin/categories", label: "Categories", icon: Tag, exact: false, permission: "categories", group: "catalog" },
  { href: "/admin/promo-codes", label: "Promo codes", icon: Percent, exact: false, permission: "promo_codes", group: "catalog" },
  { href: "/admin/pre-orders", label: "Pre-orders", icon: LinkSimple, exact: false, permission: null, group: "growth", tag: "Maintenance" },
  { href: "/admin/instagram", label: "Instagram hub", icon: InstagramLogo, exact: false, permission: null, group: "growth", tag: "Maintenance" },
  { href: "/admin/posts", label: "Journal", icon: Newspaper, exact: false, permission: "posts", group: "site" },
  { href: "/admin/legal", label: "Pages", icon: FileText, exact: false, permission: "legal_pages", group: "site" },
  { href: "/admin/notes", label: "Notes", icon: NotePencil, exact: false, permission: null, group: "site" },
  { href: "/admin/team", label: "Team", icon: UsersThree, exact: false, permission: null, group: "site" },
];

export function canSeeItem(access: AccessLevel, permission: string | null) {
  return (
    permission === null ||
    access.isOwner ||
    access.fullAccess ||
    (access.permissions as readonly string[]).includes(permission)
  );
}

/** Demo mode: the same admin, filled with sample data, under /admin/demo. Pages that are already sample-only
 * (Pre-orders, Instagram hub) keep their own address. */
export const DEMO_PREFIX = "/admin/demo";
const DEMO_EXCLUDED = ["/admin/pre-orders", "/admin/instagram"];
export const inDemo = (pathname: string) => pathname === DEMO_PREFIX || pathname.startsWith(`${DEMO_PREFIX}/`);
export const hrefFor = (item: { href: string }, demo: boolean) =>
  demo && !DEMO_EXCLUDED.includes(item.href) ? DEMO_PREFIX + item.href.slice("/admin".length) : item.href;

export function isItemActive(item: { href: string; exact: boolean }, rawPathname: string) {
  const pathname = inDemo(rawPathname) ? "/admin" + rawPathname.slice(DEMO_PREFIX.length) : rawPathname;
  return item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function activeGroupId(pathname: string): NavGroupId {
  const hit = NAV_ITEMS.find((i) => isItemActive(i, pathname));
  return hit?.group ?? "overview";
}

export const navIconButton =
  "flex shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/50 bg-white/40 text-[#2A4A61] backdrop-blur-md transition-all hover:bg-white/70 hover:text-[#1B3445] dark:border-white/12 dark:bg-white/5 dark:text-[#ADABB1] dark:hover:border-white/25 dark:hover:bg-white/12 dark:hover:text-white";
