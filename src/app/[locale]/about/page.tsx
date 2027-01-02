import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/Reveal";
import ResponsiveImage from "@/components/layout/ResponsiveImage";
import heroDesktop from "@/images/story/story-1-hero-desktop.jpg";
import heroMobile from "@/images/story/story-1-hero-mobile.jpg";
import beginning from "@/images/story/story-2-beginning.jpg";
import year1984 from "@/images/story/story-5a-1984.jpg";
import year1988 from "@/images/story/story-5b-1988.jpg";
import year1986 from "@/images/story/story-5c-1986-2026.jpg";
import togetherDesktop from "@/images/story/story-6-together-desktop.jpg";
import togetherMobile from "@/images/story/story-6-together-mobile.jpg";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  return { title: { absolute: t("metaTitle") }, description: t("metaDescription") };
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "about" });

  const years = [
    { image: year1984, year: "1984", label: t("year1984"), href: "/products/iraq-84" },
    { image: year1988, year: "1988", label: t("year1988"), href: "/products/iraq-88" },
    { image: year1986, year: "1986 – 2026", label: t("year1986"), href: "/products/40s-jersey" },
  ];
  const body = "space-y-5 text-lg leading-[1.9] text-ink/80";
  const heading = "text-display mb-6 text-3xl md:text-5xl";

  return (
    <>
      {/* 1. Opening: half photo, half text (photo full width on phones) */}
      <section className="grid md:min-h-[calc(100svh-4.75rem)] md:grid-cols-2">
        <div className="relative aspect-[9/16] max-h-[85svh] w-full bg-studio md:aspect-auto md:max-h-none">
          <ResponsiveImage desktop={heroDesktop} mobile={heroMobile} alt="" sizes="50vw" priority />
        </div>
        <div className="flex flex-col justify-center px-[clamp(1.25rem,4vw,3.5rem)] py-14 md:py-20">
          <Reveal>
            <h1 className="text-display text-[clamp(2.5rem,6vw,5.5rem)]">{t("title")}</h1>
            <p className="mt-6 text-xl leading-relaxed text-ink/80 md:text-2xl">{t("lede")}</p>
          </Reveal>
        </div>
      </section>

      {/* 2. The brand */}
      <section className="container-x grid items-center gap-10 py-16 md:grid-cols-2 md:gap-16 md:py-24">
        <div className="relative aspect-[4/5] bg-studio">
          <Image src={beginning} alt="" fill quality={85} sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
        </div>
        <Reveal>
          <h2 className={heading}>{t("brandTitle")}</h2>
          <div className={body}>
            <p>{t("brand1")}</p>
            <p>{t("brand2")}</p>
          </div>
        </Reveal>
      </section>

      {/* 3 and 4. The name, the design */}
      <section className="container-x grid gap-12 border-t border-line py-16 md:grid-cols-2 md:gap-16 md:py-24">
        <Reveal>
          <h2 className={heading}>{t("nameTitle")}</h2>
          <div className={body}>
            <p>{t("name1")}</p>
            <p>{t("name2")}</p>
          </div>
        </Reveal>
        <Reveal delay={0.08}>
          <h2 className={heading}>{t("designTitle")}</h2>
          <div className={body}>
            <p>{t("design1")}</p>
            <p>{t("design2")}</p>
          </div>
        </Reveal>
      </section>

      {/* 5. The years */}
      <section className="bg-ink py-16 text-paper md:py-24">
        <div className="container-x">
          <Reveal>
            <h2 className="text-display max-w-3xl text-3xl md:text-5xl">{t("yearsTitle")}</h2>
            <p className="mt-6 max-w-2xl text-lg leading-[1.9] text-paper/75">{t("yearsBody")}</p>
          </Reveal>
          <RevealGroup className="mt-12 grid gap-10 md:grid-cols-3 md:gap-5">
            {years.map((y) => (
              <RevealItem key={y.year}>
                <Link href={y.href} className="group block cursor-pointer">
                  <div className="relative aspect-[4/5] overflow-hidden">
                    <Image
                      src={y.image}
                      alt=""
                      fill
                      quality={85}
                      sizes="(min-width: 768px) 33vw, 100vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                  </div>
                  <p dir="ltr" className="text-display mt-4 text-2xl rtl:text-right">{y.year}</p>
                  <p className="mt-1 text-paper/70">{y.label}</p>
                </Link>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </section>

      {/* 6. Closing. The slogan is the same in every language. */}
      <section>
        <div className="relative aspect-[6/5] w-full bg-ink md:aspect-video">
          <ResponsiveImage desktop={togetherDesktop} mobile={togetherMobile} alt="" />
        </div>
        <div className="container-x flex flex-col items-center py-16 text-center md:py-24">
          <h2 dir="ltr" className="text-display text-[clamp(2rem,6vw,5rem)]">DECLARE YOUR PASSION</h2>
          <p className="mt-6 max-w-2xl text-lg leading-[1.9] text-ink/80">{t("closing")}</p>
          <Link href="/shop" className="btn btn-ink mt-8">{t("cta")}</Link>
        </div>
      </section>
    </>
  );
}
