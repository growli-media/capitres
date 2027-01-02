"use client";

import { useEffect, type RefObject } from "react";

type Tone = "ink" | "paper";
type Media = HTMLImageElement | HTMLVideoElement;

const EVERY_MS = 200;
const W = 12;
const H = 6;
let canvas: HTMLCanvasElement | null = null;

/** How much of a cover-fitted photo or film is light (0 to 1) in the part lying under `box`. */
function lightShare(media: Media, box: DOMRect): number | null {
  const video = media instanceof HTMLVideoElement;
  const mw = video ? media.videoWidth : media.naturalWidth;
  const mh = video ? media.videoHeight : media.naturalHeight;
  const r = media.getBoundingClientRect();
  if (!mw || !mh || !r.width || !r.height) return null;
  const scale = Math.max(r.width / mw, r.height / mh);
  const [px, py] = getComputedStyle(media).objectPosition.split(" ").map((v) => (v.endsWith("%") ? parseFloat(v) / 100 : 0.5));
  const left = r.left + (r.width - mw * scale) * px;
  const top = r.top + (r.height - mh * scale) * py;
  canvas ??= Object.assign(document.createElement("canvas"), { width: W, height: H });
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  try {
    // The whole picture, placed so that `box` fills the canvas. (Cropping by
    // source pixels goes wrong: a srcset photo reports a size other than its
    // real one.)
    const fx = W / box.width;
    const fy = H / box.height;
    ctx.drawImage(media, (left - box.left) * fx, (top - box.top) * fy, mw * scale * fx, mh * scale * fy);
    const d = ctx.getImageData(0, 0, W, H).data;
    let light = 0;
    // 118 is the grey on which black and white lettering read equally well.
    for (let i = 0; i < d.length; i += 4) if (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2] > 118) light++;
    return light / (W * H);
  } catch {
    return null; // picture from another site: can't be read
  }
}

/** The photo or film visible at a point, looking through overlays and the header itself. */
function mediaAt(x: number, y: number): Media | null {
  for (const el of document.elementsFromPoint(x, y)) {
    if (el instanceof HTMLVideoElement && el.readyState >= 2) return el;
    if (el instanceof HTMLImageElement && !el.closest("header") && el.complete && el.naturalWidth) return el;
  }
  return null;
}

/**
 * Keeps every [data-adapt] element inside `root` readable on the picture
 * behind it: data-tone becomes "ink" (dark lettering) on a light background
 * and "paper" (light lettering) on a dark one. See globals.css for the
 * colours. Keeps looking while `active`, because the hero is a film.
 *
 * The logo comes as two halves, [data-adapt="logo"]: they share one colour,
 * except where two different pictures meet underneath it.
 */
export function useBackdropTones(root: RefObject<HTMLElement | null>, active: boolean) {
  useEffect(() => {
    const header = root.current;
    if (!active || !header) return;
    const range = document.createRange();
    const last = new Map<HTMLElement, Media>();
    const measure = () => {
      if (document.hidden) return;
      const found = [...header.querySelectorAll<HTMLElement>("[data-adapt]")].flatMap((el) => {
        const logo = el.dataset.adapt === "logo";
        // Just the letters and icon, not the tap area around them.
        range.selectNodeContents(el);
        const r = logo ? el.getBoundingClientRect() : range.getBoundingClientRect();
        if (!r.width) return [];
        const half = el.dataset.half === "end" ? 1 : 0;
        const box = logo ? new DOMRect(r.left + (half * r.width) / 2, r.top, r.width / 2, r.height) : r;
        const media = mediaAt(box.left + box.width / 2, box.top + box.height / 2);
        const share = media && lightShare(media, box);
        return media && share !== null ? [{ el, logo, media, share, mixed: share > 0.15 && share < 0.85 }] : [];
      });
      const halves = found.filter((f) => f.logo);
      if (halves.length === 2 && halves[0].media === halves[1].media) {
        const both = (halves[0].share + halves[1].share) / 2;
        for (const h of halves) {
          h.share = both;
          h.mixed = both > 0.15 && both < 0.85;
        }
      }
      for (const { el, media, share, mixed } of found) {
        // On a new picture, decide afresh.
        const now = last.get(el) === media ? (el.dataset.tone as Tone | undefined) : undefined;
        last.set(el, media);
        // The gap in the middle stops it flickering on a mixed background.
        const next: Tone = share > 0.58 ? "ink" : share < 0.42 ? "paper" : (now ?? (share > 0.5 ? "ink" : "paper"));
        if (next !== el.dataset.tone) el.dataset.tone = next;
        // Part light, part dark: no single colour reads everywhere, so a soft
        // glow in the opposite colour carries it.
        el.toggleAttribute("data-mixed", mixed);
      }
    };
    const first = requestAnimationFrame(measure);
    const id = setInterval(measure, EVERY_MS);
    return () => {
      cancelAnimationFrame(first);
      clearInterval(id);
      header.querySelectorAll<HTMLElement>("[data-adapt]").forEach((el) => {
        delete el.dataset.tone;
        el.removeAttribute("data-mixed");
      });
    };
  }, [root, active]);
}
