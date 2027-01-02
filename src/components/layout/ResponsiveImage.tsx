import type { CSSProperties } from "react";
import { getImageProps, type StaticImageData } from "next/image";

/**
 * A cover image with its own crop for phones (under 768px) and for larger
 * screens. Both go through next/image, so each device downloads only its
 * own crop, at its own size.
 */
export default function ResponsiveImage({
  desktop,
  mobile,
  alt,
  sizes = "100vw",
  priority = false,
  className = "",
  style,
}: {
  desktop: StaticImageData;
  mobile: StaticImageData;
  alt: string;
  /** Width of the image on larger screens; phones always use 100vw. */
  sizes?: string;
  priority?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const shared = { alt, quality: 85, priority };
  const { props: d } = getImageProps({ ...shared, src: desktop, sizes });
  const { props: m } = getImageProps({ ...shared, src: mobile, sizes: "100vw" });
  return (
    <picture>
      <source media="(max-width: 767px)" srcSet={m.srcSet} sizes="100vw" />
      {/* eslint-disable-next-line jsx-a11y/alt-text */}
      <img
        {...d}
        fetchPriority={priority ? "high" : undefined}
        style={style}
        className={`absolute inset-0 h-full w-full object-cover ${className}`}
      />
    </picture>
  );
}
