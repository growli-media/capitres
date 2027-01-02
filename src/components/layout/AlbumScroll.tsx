"use client";

import { useEffect, useRef, type ReactNode } from "react";

const DURATION_MS = 550;
const EASE = "cubic-bezier(0.65, 0, 0.35, 1)";
const WHEEL_THRESHOLD = 42; // accumulated wheel delta needed to trigger an advance
const WHEEL_PAUSE_MS = 160; // this long without a wheel event ends the gesture
const TOUCH_THRESHOLD = 60; // px of drag needed to trigger an advance

/** Fired whenever the panel at rest changes, so Header.tsx can pick a
 * light/dark nav to match — window.scrollY never moves on this page (see
 * applyClipping()/onWheel's preventDefault below), so a scroll listener
 * could never learn this any other way. Each panel opts in via a
 * data-nav-theme="dark"|"light" attribute; anything unmarked (including
 * the footer, grabbed from outside this component's own children) reads
 * as "light". */
export const NAV_THEME_CHANGE_EVENT = "capitres:nav-theme-change";

/** Header lettering over a photo or film: dark ("ink") or light ("paper"),
 * one per section, set with data-nav-tone. Light unless the section says "ink". */
export type NavTone = "ink" | "paper";

function dispatchNavTheme(panel: HTMLElement) {
  const theme = panel.dataset.navTheme === "dark" ? "dark" : "light";
  const tone: NavTone = panel.dataset.navTone === "ink" ? "ink" : "paper";
  window.dispatchEvent(new CustomEvent(NAV_THEME_CHANGE_EVENT, { detail: { theme, tone } }));
}

/**
 * Homepage "photo album": each full-screen section — the hero, every panel,
 * and finally the footer — sits at rest either fully visible (translateY 0%)
 * or parked one viewport-height below (translateY 100%). Advancing forward
 * animates ONLY the incoming section from 100%->0% — it slides up and lands
 * completely on top of whichever one is resting beneath it (later DOM order
 * paints over earlier, so sections already at rest just get occluded, never
 * moving again). Advancing backward animates the current section back down,
 * revealing the one beneath, unchanged. The footer is the last stop in this
 * same stack — not a hand-off to real scrolling, it slides up and locks
 * exactly like a photo. Animation is a native CSS transition on `transform`
 * (compositor-only), not a JS scroll/loop.
 *
 * The footer is rendered by the shared layout, outside this component's own
 * DOM subtree, so it's grabbed via a query and given `position: fixed`
 * (matching the clipped viewport's on-screen position at scrollY 0) instead
 * of `position: absolute`. Because the footer's DOM node persists across
 * client-side navigation (the layout doesn't remount it), every style this
 * effect applies to it is explicitly reverted on cleanup.
 *
 * Works identically on touch: a swipe advances or retreats exactly one
 * section, same threshold-and-lock behaviour as the wheel/keyboard path.
 * A panel marked data-album-scroll (the shop grid) can be taller than the
 * screen: it scrolls normally inside its slot, and only a gesture that
 * starts at its top or bottom edge moves the album on.
 *
 * Only reduced-motion opts out entirely, falling back to plain, normal,
 * unclipped scrolling.
 */
export default function AlbumScroll({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    const viewport = viewportRef.current;
    if (!viewport) return;
    const footer = document.querySelector<HTMLElement>("footer");

    let panels: HTMLElement[] = [];
    let index = 0;
    let animating = false;
    let wheelAccum = 0;
    let touchStartX = 0;
    let touchStartY = 0;
    let touchActive = false;
    let touchRoom = { up: false, down: false }; // could the panel itself scroll when the finger landed?
    // What the wheel/trackpad gesture in progress has been used for. A trackpad
    // keeps sending events for a second or two after the fingers lift, far
    // longer than the animation, so a used gesture stays used until it ends.
    let gesture: "none" | "flip" | "inner" = "none";
    let lastWheel = 0;
    let lastDir = 0;
    let speed = 0; // smoothed size of recent wheel events
    let slowest = 0; // lowest speed since the last flip finished
    let settleTimer = 0;
    let safetyTimer = 0;

    const setResting = (el: HTMLElement, visible: boolean) => {
      // Zero only the duration (not the whole `transition` shorthand — that
      // would reset transitionProperty/timingFunction too) so the instant
      // snap doesn't clobber the real animation duration.
      const restoreDuration = el.style.transitionDuration;
      el.style.transitionDuration = "0s";
      el.style.transform = visible ? "translateY(0%)" : "translateY(100%)";
      void el.offsetHeight; // force reflow so the instant snap actually applies
      el.style.transitionDuration = restoreDuration;
    };

    const layout = () => {
      const inFlow = Array.from(viewport.children) as HTMLElement[];
      panels = footer ? [...inFlow, footer] : inFlow;
      panels.forEach((el, i) => {
        const isFooter = el === footer;
        el.style.position = isFooter ? "fixed" : "absolute";
        el.style.inset = "0";
        el.style.zIndex = isFooter ? "20" : "";
        el.style.transitionProperty = "transform";
        el.style.transitionDuration = `${DURATION_MS}ms`;
        el.style.transitionTimingFunction = EASE;
        el.style.willChange = "transform";
        if (el.hasAttribute("data-album-scroll")) {
          el.style.overflowY = "auto";
          el.style.overscrollBehavior = "contain";
          el.style.touchAction = "pan-y";
        }
        setResting(el, i <= index);
      });
      dispatchNavTheme(panels[index]);
    };

    /** Whether the panel on screen still has content of its own to scroll to. */
    const room = () => {
      const el = panels[index];
      if (!el?.hasAttribute("data-album-scroll")) return { up: false, down: false };
      return { up: el.scrollTop > 1, down: el.scrollTop + el.clientHeight < el.scrollHeight - 1 };
    };

    const settle = () => {
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        animating = false;
        wheelAccum = 0; // don't auto-chain onto a fast/long scroll — one gesture, one section
      }, 40);
    };

    const advance = (dir: number) => {
      if (animating) return;
      const next = index + dir;
      if (next < 0 || next >= panels.length) return; // already at an end
      animating = true;
      const el = dir > 0 ? panels[next] : panels[index];
      index = next;
      if (dir > 0 && el.hasAttribute("data-album-scroll")) el.scrollTop = 0;
      dispatchNavTheme(panels[next]);
      el.style.transform = dir > 0 ? "translateY(0%)" : "translateY(100%)";
      const onEnd = (e: TransitionEvent) => {
        if (e.propertyName !== "transform") return;
        el.removeEventListener("transitionend", onEnd);
        settle();
      };
      el.addEventListener("transitionend", onEnd);
      window.clearTimeout(safetyTimer);
      safetyTimer = window.setTimeout(() => {
        el.removeEventListener("transitionend", onEnd);
        if (animating) settle();
      }, DURATION_MS + 150);
    };

    const locked = () => document.body.style.overflow === "hidden"; // cart/menu open

    const onWheel = (e: WheelEvent) => {
      if (locked()) return;
      // Firefox can report lines instead of pixels.
      const delta = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY;
      if (!delta) return; // purely sideways
      const dir = delta > 0 ? 1 : -1;
      const paused = e.timeStamp - lastWheel > WHEEL_PAUSE_MS;
      lastWheel = e.timeStamp;
      speed = paused || dir !== lastDir ? Math.abs(delta) : speed * 0.7 + Math.abs(delta) * 0.3;
      if (animating) {
        e.preventDefault();
        gesture = "flip"; // anything that starts mid-animation is used up too
        slowest = speed;
        lastDir = dir;
        return;
      }
      slowest = Math.min(slowest, speed);
      // A new gesture: after a pause, the other way, or a fresh push on top of
      // the fading tail of the last one.
      if (paused || dir !== lastDir || speed > slowest * 2.5 + 15) {
        gesture = "none";
        wheelAccum = 0;
        slowest = speed;
      }
      lastDir = dir;
      if (gesture !== "flip") {
        const r = room();
        if (dir > 0 ? r.down : r.up) {
          gesture = "inner";
          wheelAccum = 0;
          return; // the panel scrolls itself
        }
      }
      e.preventDefault();
      if (gesture !== "none") return; // one gesture, one section
      wheelAccum += delta;
      if (Math.abs(wheelAccum) >= WHEEL_THRESHOLD) {
        wheelAccum = 0;
        gesture = "flip";
        advance(dir);
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (locked() || animating) return;
      const el = e.target as HTMLElement | null;
      if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      const down = e.key === "ArrowDown" || e.key === "PageDown" || e.key === " ";
      const up = e.key === "ArrowUp" || e.key === "PageUp";
      const r = room();
      if ((down && r.down) || (up && r.up)) {
        // Space on a focused button or link still presses it.
        if (e.key === " " && el && /^(BUTTON|A)$/.test(el.tagName)) return;
        e.preventDefault();
        const step = e.key.startsWith("Arrow") ? 120 : window.innerHeight * 0.8;
        panels[index].scrollBy({ top: down ? step : -step, behavior: "smooth" });
        return;
      }
      if (down) {
        e.preventDefault();
        advance(1);
      } else if (up) {
        e.preventDefault();
        advance(-1);
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (locked() || e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      touchActive = true;
      touchRoom = room();
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!touchActive || locked() || animating) return;
      const t = e.touches[0];
      const dy = touchStartY - t.clientY; // positive = swiped up = advance
      const dx = touchStartX - t.clientX;
      if (Math.abs(dy) <= Math.abs(dx)) return; // mostly horizontal — leave it alone
      if (dy > 0 ? touchRoom.down : touchRoom.up) return; // native scroll inside the panel
      e.preventDefault();
      if (Math.abs(dy) >= TOUCH_THRESHOLD) {
        touchActive = false; // one gesture, one section — ignore the rest of this drag
        advance(dy > 0 ? 1 : -1);
      }
    };

    const onTouchEnd = () => {
      touchActive = false;
    };

    const applyClipping = () => {
      viewport.style.height = "100svh";
      viewport.style.overflow = "hidden";
      viewport.style.touchAction = "none";
      layout();
    };

    const onResize = () => layout();

    applyClipping();
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd);
    window.addEventListener("resize", onResize);

    return () => {
      window.clearTimeout(settleTimer);
      window.clearTimeout(safetyTimer);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("resize", onResize);
      // The footer's DOM node persists across client-side navigation (the
      // shared layout doesn't remount it) — every style applied above must
      // be explicitly reverted here, or it stays position:fixed forever.
      panels.forEach((el) => {
        el.style.position = "";
        el.style.inset = "";
        el.style.zIndex = "";
        el.style.transform = "";
        el.style.transition = "";
        el.style.willChange = "";
        el.style.overflowY = "";
        el.style.overscrollBehavior = "";
        el.style.touchAction = "";
      });
      viewport.style.height = "";
      viewport.style.overflow = "";
      viewport.style.touchAction = "";
    };
  }, []);

  return (
    <div ref={viewportRef} className={`relative ${className}`}>
      {children}
    </div>
  );
}
