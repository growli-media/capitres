import { getTranslations, setRequestLocale } from "next-intl/server";
import { catalog } from "@/lib/catalog";
import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import FullBleedPanel from "@/components/layout/FullBleedPanel";
import SplitPanel from "@/components/layout/SplitPanel";
import AlbumScroll from "@/components/layout/AlbumScroll";
import { Reveal } from "@/components/motion/Reveal";
import ProductCard from "@/components/product/ProductCard";
import ProductGrid from "@/components/shop/ProductGrid";
import jacketPoster from "@/images/home/hero-iraq90-desktop-poster.jpg";
import jacketPosterMobile from "@/images/home/hero-iraq90-mobile-poster.jpg";
import fortyImage from "@/images/home/40-years-desktop.jpg";
import fortyImageMobile from "@/images/home/40-years-mobile.jpg";
import iraq88Image from "@/images/home/iraq-88-desktop.jpg";
import iraq88ImageMobile from "@/images/home/iraq-88-mobile.jpg";
import royalImage from "@/images/home/royal-desktop.jpg";
import royalImageMobile from "@/images/home/royal-mobile.jpg";

/** How many products the grid at the end of the page shows; "Shop All" leads to the rest. */
const GRID_MAX = 12;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [tHome, tNav, allProducts] = await Promise.all([
    getTranslations({ locale, namespace: "home" }),
    getTranslations({ locale, namespace: "nav" }),
    catalog.getProducts({}, "featured"),
  ]);

  const products = allProducts
    .filter((p) => !p.giftCard && p.images.length > 0)
    .slice(0, GRID_MAX);

  return (
    <AlbumScroll className="-mt-16 md:-mt-[4.75rem]">
      {/* ---------------- 1: the '90 jacket film ---------------- */}
      <FullBleedPanel
        image={jacketPoster}
        imageMobile={jacketPosterMobile}
        videoSrc="/hero-iraq90-desktop-v2.mp4"
        videoSrcMobile="/hero-iraq90-mobile-v2.mp4"
        title={tHome("jacketTitle")}
        sub={tHome("jacketSub")}
        ctaLabel={tHome("jacketCta")}
        href="/products/iraq-90-v2-jacket"
        showScrollCue
      />

      {/* ---------------- 2: two products, side by side ---------------- */}
      <SplitPanel
        left={{
          image: fortyImage,
          imageMobile: fortyImageMobile,
          alt: tHome("fortyAlt"),
          label: tHome("fortyTitle"),
          sub: tHome("fortySub"),
          cta: tHome("fortyCta"),
          href: "/products/40s-jersey",
        }}
        right={{
          image: iraq88Image,
          imageMobile: iraq88ImageMobile,
          alt: tHome("iraq88Alt"),
          label: tHome("iraq88Title"),
          sub: tHome("iraq88Sub"),
          cta: tHome("iraq88Cta"),
          href: "/products/iraq-88",
        }}
      />

      {/* ---------------- 3: Royal Era ---------------- */}
      <FullBleedPanel
        image={royalImage}
        imageMobile={royalImageMobile}
        alt={tHome("royalAlt")}
        title={tHome("royalTitle")}
        sub={tHome("royalSub")}
        ctaLabel={tHome("royalCta")}
        href="/products/royal-jersey"
      />

      {/* ---------------- 4: the shop, then our story ----------------
          The same still grid as the Shop All page. It can be taller than the
          screen, so this panel scrolls by itself (see AlbumScroll). */}
      <section
        data-nav-theme="light"
        data-album-scroll
        className="min-h-[100svh] w-full bg-paper text-ink"
      >
        {products.length > 0 && (
          <div className="container-x pb-14 pt-24 md:pb-20 md:pt-32">
            <Reveal>
              <Link href="/shop" className="mb-8 block text-center transition-opacity hover:opacity-70">
                <h2 className="cta-underline text-display text-3xl sm:text-4xl md:text-5xl">
                  {tNav("shopAll")}
                </h2>
              </Link>
            </Reveal>
            <ProductGrid>
              {products.map((p) => (
                <li key={p.id}>
                  <ProductCard
                    product={p}
                    sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, 50vw"
                  />
                </li>
              ))}
            </ProductGrid>
          </div>
        )}
        <div className="border-t border-line">
          <div className="container-x flex flex-col items-center py-14 text-center md:py-20">
            <h2 className="text-display text-3xl md:text-4xl">{tHome("storyTitle")}</h2>
            <p className="mt-3 text-ink/65">{tHome("storySub")}</p>
            <Link href="/about" className="btn btn-ink mt-6">
              {tHome("storyCta")}
            </Link>
          </div>
        </div>
      </section>
    </AlbumScroll>
  );
}
