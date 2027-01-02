import type { StaticImageData } from "next/image";
import { Link } from "@/i18n/navigation";
import HeroMedia from "./HeroMedia";
import ResponsiveImage from "./ResponsiveImage";
import { Reveal } from "@/components/motion/Reveal";

/**
 * Full-viewport panel with bottom-anchored text over a film (looping, with a
 * pause button) or, when no film is given, over a photo. Desktop and phones
 * each get their own crop. The header is black over the film (mostly bright
 * sky) and white over a photo, which gets a soft shade at the top for it.
 */
export default function FullBleedPanel({
  image,
  imageMobile,
  alt = "",
  videoSrc,
  videoSrcMobile,
  title,
  sub,
  ctaLabel,
  href,
  showScrollCue = false,
}: {
  image: StaticImageData;
  imageMobile: StaticImageData;
  alt?: string;
  videoSrc?: string;
  videoSrcMobile?: string;
  title: string;
  sub?: string;
  ctaLabel: string;
  href: string;
  /** Only the very first panel a visitor sees needs the "keep scrolling" hint. */
  showScrollCue?: boolean;
}) {
  return (
    <section data-nav-theme="dark" data-nav-tone={videoSrc ? "ink" : "paper"} className="relative h-[100svh] w-full overflow-hidden bg-ink">
      {videoSrc ? (
        <HeroMedia poster={image} posterMobile={imageMobile} videoSrc={videoSrc} videoSrcMobile={videoSrcMobile} />
      ) : (
        <ResponsiveImage desktop={image} mobile={imageMobile} alt={alt} />
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background: `${videoSrc ? "" : "linear-gradient(to bottom, rgba(11,11,11,.5), rgba(11,11,11,.28) 9%, rgba(11,11,11,0) 20%), "}linear-gradient(to top, rgba(11,11,11,.9), rgba(11,11,11,.5) 26%, rgba(11,11,11,0) 52%)`,
        }}
      />
      <Reveal className="absolute inset-x-0 bottom-0 flex flex-col items-center px-8 pb-16 text-center text-paper md:pb-20">
        <h2 className="text-display max-w-4xl text-4xl md:text-6xl">{title}</h2>
        {sub && <p className="mt-4 max-w-xl text-paper/80 md:text-lg">{sub}</p>}
        <Link href={href} className="text-eyebrow cta-underline mt-6 text-paper/90">
          {ctaLabel}
        </Link>
        {showScrollCue && (
          <span aria-hidden="true" className="scroll-cue mt-4" />
        )}
      </Reveal>
    </section>
  );
}
