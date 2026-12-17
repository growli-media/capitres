import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { schrifted, notoArabic } from "@/lib/fonts";
import { routing, isRtl } from "@/i18n/routing";
import { catalog } from "@/lib/catalog";
import { CurrencyProvider } from "@/components/currency/CurrencyProvider";
import Header, {
  type NavCategory,
  type NavCollection,
} from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import CartDrawer from "@/components/layout/CartDrawer";
import CartPersistence from "@/components/cart/CartPersistence";
import CookieNotice from "@/components/layout/CookieNotice";
import SmoothScroll from "@/components/motion/SmoothScroll";
import PageTransition from "@/components/motion/PageTransition";
import RouteWipe from "@/components/motion/RouteWipe";
import AnalyticsScripts from "@/components/analytics/AnalyticsScripts";
import PageviewTracker from "@/components/analytics/PageviewTracker";
import VisitTracker from "@/components/analytics/VisitTracker";
import PopupHost from "@/components/popup/PopupHost";
import SetPopup from "@/components/sets/SetPopup";
import AnnouncementHost from "@/components/layout/AnnouncementHost";
import FxInit from "@/components/currency/FxInit";
import { loadRates } from "@/lib/fx";
import { activePixelId } from "@/lib/tracking/meta-pixel";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    metadataBase: new URL(
      process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
    ),
    title: {
      default: t("home"),
      template: `%s — ${t("siteName")}`,
    },
    description: t("description"),
    alternates: {
      languages: Object.fromEntries(routing.locales.map((l) => [l, `/${l}`])),
    },
    openGraph: {
      siteName: t("siteName"),
      type: "website",
      locale,
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  const rates = await loadRates();
  const metaPixelId = await activePixelId();
  const t = await getTranslations({ locale, namespace: "a11y" });
  const [collections, categories] = await Promise.all([
    catalog.getCollections(),
    catalog.getCategories(),
  ]);
  const navCollections: NavCollection[] = collections.map((c) => ({
    slug: c.slug,
    title: c.title,
    tagline: c.tagline,
    image: c.heroImage.src,
    imageAlt: c.heroImage.alt,
    archived: c.archived,
  }));
  const navCategories: NavCategory[] = categories.map((c) => ({
    slug: c.slug,
    title: c.title,
  }));

  return (
    <html
      lang={locale}
      dir={isRtl(locale) ? "rtl" : "ltr"}
      className={`storefront ${schrifted.variable} ${notoArabic.variable}`}
    >
      <body>
        <FxInit rates={rates} />
        <AnalyticsScripts metaPixelId={metaPixelId} />
        <NextIntlClientProvider>
          <CurrencyProvider>
            <PageviewTracker />
            <VisitTracker />
            <CartPersistence />
            <SmoothScroll />
            {/* Two RTL fixes, both about the *hidden* state of this link.
                `sr-only` leaves it absolutely positioned at its static
                position, which in RTL is the right edge — so it spilled past
                the viewport and Arabic phones zoomed the whole page out to
                fit. `start-0 top-0` pins it inside instead, and the padding
                moved to `focus:` because applied unconditionally it beat
                sr-only's own `padding: 0` and gave the hidden link a ~33px
                box. Visible/focused appearance is unchanged. */}
            <a
              href="#main"
              className="sr-only start-0 top-0 z-50 bg-ink text-paper focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:px-4 focus:py-3"
            >
              {t("skipToContent")}
            </a>
            {/* Header now reads useSearchParams() (to close the mobile
                menu on query-only navigations too — see Header.tsx),
                which requires a Suspense boundary or Next forces the
                whole route to render dynamically. The fallback matches
                the header's own height so there's no layout shift. */}
            <AnnouncementHost />
            <Suspense fallback={<div className="h-16 md:h-[4.75rem]" />}>
              <Header collections={navCollections} categories={navCategories} />
            </Suspense>
            <main id="main">
              <PageTransition>{children}</PageTransition>
            </main>
            <Footer />
            <CartDrawer />
            <CookieNotice />
            <PopupHost />
            <SetPopup />
            <RouteWipe />
          </CurrencyProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
