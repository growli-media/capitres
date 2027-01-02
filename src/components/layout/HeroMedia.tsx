"use client";

import { useEffect, useRef, useState } from "react";
import type { StaticImageData } from "next/image";
import { Pause, Play } from "@phosphor-icons/react";
import ResponsiveImage from "./ResponsiveImage";
import { usePrefersReducedMotion } from "@/components/motion/usePrefersReducedMotion";

/**
 * Full-screen hero media, Saint-Laurent style: a muted, looped, autoplaying
 * campaign film over a static poster, with a play/pause control in the
 * corner. When no film is supplied the poster carries a slow, subtle
 * cinematic drift instead — so the section always feels alive, and dropping
 * a real clip at /public/hero.mp4 (set videoSrc="/hero.mp4") is instant.
 */
export default function HeroMedia({
  poster,
  posterMobile,
  videoSrc,
  videoSrcMobile,
  objectPosition = "50% 28%",
}: {
  poster: StaticImageData;
  /** Upright crops for phones (under 768px). */
  posterMobile: StaticImageData;
  videoSrc?: string;
  videoSrcMobile?: string;
  objectPosition?: string;
}) {
  const reducedMotion = usePrefersReducedMotion();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  // The film is part of the HTML, so it starts without waiting for the page's
  // scripts. People who asked their device for less motion get the photo: for
  // them no source matches, and nothing is downloaded.
  const motionOk = "(prefers-reduced-motion: no-preference)";

  // `autoPlay` alone is not enough: React leaves `muted` out of the HTML, so
  // phones may refuse to start the film, and battery saver blocks it until
  // the first touch. So: mute it for real, start it, and if the browser
  // still says no, start it at the visitor's first touch, click or key.
  const stopped = useRef(false); // the visitor pressed pause: leave it alone
  useEffect(() => {
    const v = videoRef.current;
    if (reducedMotion || !v) return;
    v.muted = true;
    v.defaultMuted = true;
    const start = () => {
      if (!stopped.current && v.paused) v.play().catch(() => {});
    };
    const onGesture = (e: Event) => {
      if ((e.target as Element | null)?.closest?.("[data-hero-toggle]")) return;
      start();
    };
    const onVisible = () => document.visibilityState === "visible" && start();
    const gestures = ["touchend", "click", "keydown"] as const;
    start();
    // It may have started before this code was ready.
    const sync = requestAnimationFrame(() => setPlaying(!v.paused));
    v.addEventListener("canplay", start);
    window.addEventListener("pageshow", start);
    document.addEventListener("visibilitychange", onVisible);
    gestures.forEach((g) => document.addEventListener(g, onGesture, { passive: true }));
    return () => {
      cancelAnimationFrame(sync);
      v.removeEventListener("canplay", start);
      window.removeEventListener("pageshow", start);
      document.removeEventListener("visibilitychange", onVisible);
      gestures.forEach((g) => document.removeEventListener(g, onGesture));
    };
  }, [reducedMotion]);

  function toggle() {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      stopped.current = false;
      v.play().catch(() => {});
    } else {
      stopped.current = true;
      v.pause();
    }
  }

  return (
    <div className="absolute inset-0">
      <ResponsiveImage
        desktop={poster}
        mobile={posterMobile}
        alt=""
        priority
        style={{ objectPosition }}
        className={`${!videoSrc && !reducedMotion ? "hero-kenburns" : ""}`}
      />
      {videoSrc && (
        <>
          <video
            ref={videoRef}
            className="absolute inset-0 h-full w-full object-cover motion-reduce:hidden"
            style={{ objectPosition }}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            aria-hidden="true"
          >
            {videoSrcMobile && <source src={videoSrcMobile} type="video/mp4" media={`(max-width: 767px) and ${motionOk}`} />}
            <source src={videoSrc} type="video/mp4" media={motionOk} />
          </video>
          <button
            type="button"
            data-hero-toggle
            onClick={toggle}
            aria-label={playing ? "Pause video" : "Play video"}
            className="absolute bottom-6 end-6 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-paper/40 text-paper/80 backdrop-blur-sm transition-colors motion-reduce:hidden hover:border-paper hover:text-paper"
          >
            {playing ? (
              <Pause size={14} weight="fill" />
            ) : (
              <Play size={14} weight="fill" />
            )}
          </button>
        </>
      )}
    </div>
  );
}
