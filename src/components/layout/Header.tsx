"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowUpRight,
  CaretDown,
  ShoppingBag,
  List,
  X,
} from "@phosphor-icons/react";
import { Link, usePathname } from "@/i18n/navigation";
import { pick, type LocalizedString } from "@/lib/content";
import { useCart, useCartCount } from "@/lib/cart/store";
import type { ImageSource } from "@/lib/catalog/types";
import { GIFT_CARDS_ENABLED, GIFT_CARD_CATEGORY } from "@/lib/commerce/config";
import { NAV_THEME_CHANGE_EVENT } from "./AlbumScroll";
import { useBackdropTones } from "./useBackdropTones";
import LanguageSwitcher from "./LanguageSwitcher";
import CurrencySwitcher from "@/components/currency/CurrencySwitcher";

export interface NavCollection {
  slug: string;
  title: LocalizedString;
  tagline: LocalizedString;
  image: ImageSource;
  imageAlt: LocalizedString;
  archived?: boolean;
}

export interface NavCategory {
  slug: string;
  title: LocalizedString;
}

type MegaPanel = "shop" | "collections" | null;

/**
 * Global header: sticky translucent bar, hover/focus mega-menus on
 * desktop, full-screen overlay menu on mobile, language switcher and
 * cart trigger. All spacing is logical so RTL mirrors for free.
 */
export default function Header({
  collections,
  categories,
}: {
  collections: NavCollection[];
  categories: NavCategory[];
}) {
  const locale = useLocale();
  const t = useTranslations("nav");
  const tA11y = useTranslations("a11y");
  const pathname = usePathname();
  // usePathname() alone never changes for a query-only navigation (e.g.
  // /shop -> /shop?gender=men both report pathname "/shop"), so the
  // close-on-navigate effect below used to silently no-op for exactly the
  // links this menu is built around — tap "Men", then "New Arrivals" from
  // there, and the overlay never closed, hiding the page that loaded
  // underneath it. Tracking the query string too (next/navigation's
  // useSearchParams, not next-intl's wrapper — it doesn't re-export this)
  // makes every one of those transitions count as "navigated" as well.
  const searchParams = useSearchParams();
  const openCart = useCart((s) => s.open);
  const count = useCartCount();

  const [panel, setPanel] = useState<MegaPanel>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // AlbumScroll (currently just the homepage) owns this signal — it
  // dispatches whenever the panel at rest changes, since window.scrollY
  // never moves on that page (a plain scroll listener would never fire;
  // see AlbumScroll.tsx). Pages with no AlbumScroll never dispatch, so
  // they simply keep the initial guess below — identical to every
  // non-homepage page's previous always-light behavior.
  const [navTheme, setNavTheme] = useState<"dark" | "light">(
    pathname === "/" ? "dark" : "light",
  );
  useEffect(() => {
    setNavTheme(pathname === "/" ? "dark" : "light");
    function onThemeChange(e: Event) {
      const detail = (e as CustomEvent<{ theme: "dark" | "light" }>).detail;
      setNavTheme(detail.theme);
    }
    window.addEventListener(NAV_THEME_CHANGE_EVENT, onThemeChange);
    return () => window.removeEventListener(NAV_THEME_CHANGE_EVENT, onThemeChange);
  }, [pathname]);

  // Close menus on navigation and lock body scroll for the mobile overlay.
  // Keyed off the STRING value, not the searchParams object itself: that
  // object isn't guaranteed referentially stable across re-renders (two
  // renders for the same URL can hand back different instances), so
  // depending on it directly reran this effect on renders that weren't a
  // real navigation — including the very re-render triggered by opening
  // the menu, immediately stomping mobileOpen back to false and making
  // the menu impossible to reopen after any earlier navigation.
  const searchParamsString = searchParams.toString();
  useEffect(() => {
    setPanel(null);
    setMobileOpen(false);
  }, [pathname, searchParamsString]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setPanel(null);
        setMobileOpen(false);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const scheduleClose = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setPanel(null), 160);
  }, []);

  const cancelClose = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);

  const shopLinks: { href: string; label: string; emphasis?: boolean }[] = [
    { href: "/shop", label: t("shopAll"), emphasis: true },
    { href: "/shop?new=1", label: t("newArrivals") },
    { href: "/shop?gender=men", label: t("men") },
    { href: "/shop?gender=women", label: t("women") },
    { href: "/shop?gender=unisex", label: t("unisex") },
    { href: "/shop?sale=1", label: t("sale") },
    ...(GIFT_CARDS_ENABLED
      ? [{ href: "/gift-cards", label: t("giftCards") }]
      : []),
  ];

  const categoryLinks = categories
    .filter((c) => GIFT_CARDS_ENABLED || c.slug !== GIFT_CARD_CATEGORY)
    .map((c) => ({
      href:
        c.slug === GIFT_CARD_CATEGORY
          ? "/gift-cards"
          : `/shop?category=${c.slug}`,
      slug: c.slug,
      title: c.title,
    }));

  const featured = collections[0];

  // Transparent over whatever data-nav-theme="dark" section (a photo or film)
  // is currently at rest; solid whenever a menu is open, and on every page
  // with no marked sections.
  const dark = navTheme === "dark" && !panel && !mobileOpen;

  // Over a picture, the logo and every menu item turn dark on a light
  // background and light on a dark one (see useBackdropTones). Until that is
  // known: dark on phones (the opening film starts on sky), light on larger
  // screens (it starts on the black jacket).
  const headerRef = useRef<HTMLElement>(null);
  useBackdropTones(headerRef, dark);

  return (
    <header
      ref={headerRef}
      data-over={dark ? "" : undefined}
      className={`sticky top-0 z-40 border-b transition-colors duration-300 ${
        dark
          ? "border-transparent bg-transparent text-ink md:text-paper"
          : "border-line bg-paper/95 text-ink backdrop-blur-md"
      }`}
      onMouseLeave={scheduleClose}
      onMouseEnter={cancelClose}
    >
      <div className="container-x grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-4 md:h-[4.75rem]">
        {/* Left: mobile trigger + desktop left-nav (Shop / Collections) */}
        <div className="flex items-center justify-start gap-1">
          <button
            type="button"
            data-adapt
            className="-ms-2 flex min-h-11 min-w-11 cursor-pointer items-center justify-center lg:hidden"
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            aria-label={mobileOpen ? tA11y("closeMenu") : tA11y("openMenu")}
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X size={22} /> : <List size={22} />}
          </button>
          <nav
            aria-label={tA11y("mainNav")}
            className="hidden items-center lg:flex"
          >
            <ul className="flex items-center">
              <li
                onMouseEnter={() => {
                  cancelClose();
                  setPanel("shop");
                }}
              >
                <button
                  type="button"
                  aria-expanded={panel === "shop"}
                  aria-controls="mega-shop"
                  onClick={() => setPanel(panel === "shop" ? null : "shop")}
                  data-adapt
                  className="nav-link flex min-h-11 cursor-pointer items-center gap-1 pe-5"
                >
                  {t("shop")}
                  <CaretDown
                    size={10}
                    aria-hidden="true"
                    className={`transition-transform duration-200 ${panel === "shop" ? "rotate-180" : ""}`}
                  />
                </button>
              </li>
              <li
                onMouseEnter={() => {
                  cancelClose();
                  setPanel("collections");
                }}
              >
                <button
                  type="button"
                  aria-expanded={panel === "collections"}
                  aria-controls="mega-collections"
                  onClick={() =>
                    setPanel(panel === "collections" ? null : "collections")
                  }
                  data-adapt
                  className="nav-link flex min-h-11 cursor-pointer items-center gap-1 pe-5"
                >
                  {t("collections")}
                  <CaretDown
                    size={10}
                    aria-hidden="true"
                    className={`transition-transform duration-200 ${panel === "collections" ? "rotate-180" : ""}`}
                  />
                </button>
              </li>
            </ul>
          </nav>
        </div>

        {/* Center: wordmark — stays Latin in every locale, like the prints.
            Black and white versions sit on top of each other and cross-fade. */}
        <Link
          href="/"
          onMouseEnter={() => setPanel(null)}
          className="relative flex cursor-pointer items-center justify-center"
        >
          {/* Two halves, so each can follow its own picture on the split panel. */}
          {(["start", "end"] as const).map((half) => (
            <span
              key={half}
              data-adapt="logo"
              data-half={half}
              aria-hidden={half === "end" || undefined}
              className={half === "start" ? "relative block [clip-path:inset(-12px_50%_-12px_-12px)]" : "absolute inset-0 block [clip-path:inset(-12px_-12px_-12px_50%)]"}
            >
              <Image
                src="/brand/logo-black.svg"
                alt={half === "start" ? "Capitres" : ""}
                width={867}
                height={99}
                priority
                className="logo-ink h-3.5 w-auto md:h-4"
              />
              <Image
                src="/brand/logo-white.svg"
                alt=""
                aria-hidden="true"
                width={867}
                height={99}
                priority
                className="logo-paper absolute inset-0 h-3.5 w-auto md:h-4"
              />
            </span>
          ))}
        </Link>

        {/* Right: desktop right-nav (Journal / Our Story / Contact) + actions */}
        <div className="flex items-center justify-end gap-1">
          <nav
            aria-label={tA11y("mainNav")}
            className="hidden items-center lg:flex"
          >
            <ul className="flex items-center">
              {[
                { href: "/blog", label: t("journal") },
                { href: "/about", label: t("about") },
                { href: "/contact", label: t("contact") },
              ].map((item) => (
                <li key={item.href} onMouseEnter={() => setPanel(null)}>
                  <Link
                    href={item.href}
                    data-adapt
                    className="nav-link flex min-h-11 items-center ps-5"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="hidden items-center ps-3 sm:flex">
            <span data-adapt><CurrencySwitcher tone="inherit" /></span>
            <span data-adapt><LanguageSwitcher tone="inherit" /></span>
          </div>
          <button
            type="button"
            onClick={openCart}
            data-adapt
            aria-label={tA11y("openCart", { count })}
            className="relative -me-2 flex min-h-11 min-w-11 cursor-pointer items-center justify-center transition-opacity hover:opacity-60"
          >
            <ShoppingBag size={21} />
            {count > 0 && (
              <span
                aria-hidden="true"
                className="absolute end-1 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-ink px-1 text-[10px] font-bold text-paper"
              >
                {count}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* ---------- Desktop mega panels ---------- */}
      <div
        className={`absolute inset-x-0 top-full hidden border-b border-line bg-paper shadow-[0_24px_48px_-24px_rgba(11,10,9,0.18)] lg:block ${
          panel ? "" : "pointer-events-none"
        }`}
        style={{
          opacity: panel ? 1 : 0,
          transform: panel ? "translateY(0)" : "translateY(-6px)",
          transition: "opacity 220ms ease, transform 220ms ease",
        }}
        onMouseEnter={cancelClose}
        onMouseLeave={scheduleClose}
      >
        {panel === "shop" && (
          <div
            id="mega-shop"
            className="container-x grid grid-cols-12 gap-10 py-12"
          >
            {/* Three link columns — YSL-style */}
            <div className="col-span-7 grid grid-cols-3 gap-8">
              <div>
                <p className="text-eyebrow mb-6 text-ink/45">{t("shop")}</p>
                <ul className="space-y-3">
                  {shopLinks.map((l) => (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        className={`link-underline inline-flex items-center text-sm ${
                          l.emphasis ? "font-bold" : "font-medium"
                        }`}
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-eyebrow mb-6 text-ink/45">
                  {t("byCategory")}
                </p>
                <ul className="space-y-3">
                  {categoryLinks.map((c) => (
                    <li key={c.slug}>
                      <Link
                        href={c.href}
                        className="link-underline inline-flex items-center text-sm font-medium"
                      >
                        {pick(c.title, locale)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-eyebrow mb-6 text-ink/45">
                  {t("collections")}
                </p>
                <ul className="space-y-3">
                  {collections
                    .filter((c) => !c.archived)
                    .slice(0, 6)
                    .map((c) => (
                      <li key={c.slug}>
                        <Link
                          href={`/collections/${c.slug}`}
                          className="link-underline inline-flex items-center text-sm font-medium"
                        >
                          {pick(c.title, locale)}
                        </Link>
                      </li>
                    ))}
                  <li>
                    <Link
                      href="/collections"
                      className="link-underline inline-flex items-center text-sm text-ink/55"
                    >
                      {t("explore")}
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
            {featured && (
              <Link
                href={`/collections/${featured.slug}`}
                className="group relative col-span-5 min-h-64 cursor-pointer overflow-hidden bg-ink text-paper"
              >
                <Image
                  src={featured.image}
                  alt={pick(featured.imageAlt, locale)}
                  fill
                  sizes="40vw"
                  className="object-cover opacity-80 transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/70 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-6">
                  <div>
                    <p className="text-eyebrow text-paper/70">
                      {t("featuredCollection")}
                    </p>
                    <p className="text-display mt-1 text-2xl">
                      {pick(featured.title, locale)}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                    {t("explore")}
                    <ArrowUpRight
                      size={16}
                      aria-hidden="true"
                      className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 rtl:-scale-x-100"
                    />
                  </span>
                </div>
              </Link>
            )}
          </div>
        )}

        {panel === "collections" && (
          <div
            id="mega-collections"
            className="container-x grid grid-cols-2 gap-6 py-10 xl:grid-cols-4"
          >
            {collections.map((c) => (
              <Link
                key={c.slug}
                href={`/collections/${c.slug}`}
                className="group cursor-pointer"
              >
                <div className="relative aspect-[5/4] overflow-hidden bg-studio">
                  <Image
                    src={c.image}
                    alt={pick(c.imageAlt, locale)}
                    fill
                    sizes="22vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </div>
                <p className="mt-3 text-sm font-bold">
                  <span className="link-underline">{pick(c.title, locale)}</span>
                </p>
                <p className="mt-1 text-xs text-ink/65">
                  {pick(c.tagline, locale)}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* ---------- Mobile overlay menu ----------
          NOTE: the header's backdrop-filter creates a containing block,
          so this panel uses absolute (not fixed) positioning below the
          bar with an explicit viewport-height calc. */}
      <div
        id="mobile-menu"
        className={`absolute inset-x-0 top-full z-40 h-[calc(100dvh-4rem)] overflow-y-auto bg-paper transition-[opacity,transform] duration-300 md:h-[calc(100dvh-4.5rem)] lg:hidden ${
          mobileOpen
            ? "translate-y-0 opacity-100"
            : "pointer-events-none translate-y-2 opacity-0"
        }`}
        aria-hidden={!mobileOpen}
        inert={!mobileOpen}
      >
        <nav aria-label={tA11y("mainNav")} className="container-x py-8">
          <div className="mb-8 space-y-4 border-b border-line pb-6 sm:hidden">
            <CurrencySwitcher layout="inline" />
            <LanguageSwitcher layout="inline" />
          </div>

          <p className="text-eyebrow mb-4 text-ink/60">{t("shop")}</p>
          <ul className="space-y-1 border-b border-line pb-6">
            {shopLinks.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="text-display flex min-h-12 items-center text-3xl"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>

          <p className="text-eyebrow mb-4 mt-8 text-ink/60">
            {t("collections")}
          </p>
          <ul className="space-y-1 border-b border-line pb-6">
            {collections.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/collections/${c.slug}`}
                  className="flex min-h-12 items-center text-xl font-bold"
                >
                  {pick(c.title, locale)}
                </Link>
              </li>
            ))}
          </ul>

          <ul className="mt-8 space-y-1">
            {[
              { href: "/blog", label: t("journal") },
              { href: "/about", label: t("about") },
              { href: "/contact", label: t("contact") },
            ].map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="flex min-h-12 items-center text-lg font-semibold"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
