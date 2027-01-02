import type { StaticImageData } from "next/image";
import { Link } from "@/i18n/navigation";
import ResponsiveImage from "./ResponsiveImage";
import { Reveal } from "@/components/motion/Reveal";

type Half = {
  image: StaticImageData;
  imageMobile: StaticImageData;
  alt: string;
  label: string;
  /** Optional line between the title and the CTA. */
  sub?: string;
  cta: string;
  href: string;
};

/**
 * A full-viewport section split into two halves side by side (stacked on
 * mobile) — YSL's "two tiles" moment. Each half is a full-bleed image with its
 * label and link along the bottom, clear of the face and the crest.
 */
export default function SplitPanel({
  left,
  right,
}: {
  left: Half;
  right: Half;
}) {
  return (
    <section data-nav-theme="dark" data-nav-tone="paper" className="relative grid h-[100svh] w-full grid-cols-1 md:grid-cols-2">
      {[left, right].map((h, i) => (
        <Link
          key={i}
          href={h.href}
          className="group relative flex cursor-pointer items-end justify-center overflow-hidden bg-studio"
        >
          <ResponsiveImage
            desktop={h.image}
            mobile={h.imageMobile}
            alt={h.alt}
            sizes="50vw"
            className="transition-transform duration-[1200ms] ease-out group-hover:scale-105"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background: `linear-gradient(to top, rgba(11,11,11,.82), rgba(11,11,11,.38) 27%, rgba(11,11,11,0) 50%)`,
            }}
          />
          {/* Soft shade under the white header; on phones only the top half is under it. */}
          <div
            aria-hidden="true"
            className={`absolute inset-x-0 top-0 h-[20svh] bg-gradient-to-b from-ink/50 via-ink/25 to-transparent ${i === 0 ? "" : "max-md:hidden"}`}
          />
          <Reveal className="relative z-10 flex flex-col items-center px-4 pb-5 text-center text-paper md:pb-12">
            <h2 className="text-display text-3xl md:text-5xl">{h.label}</h2>
            {h.sub && <p className="mt-3 text-paper/80 md:text-lg">{h.sub}</p>}
            <span className="text-eyebrow cta-underline mt-4">{h.cta}</span>
          </Reveal>
        </Link>
      ))}
    </section>
  );
}
