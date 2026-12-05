"use client";

import { useEffect } from "react";
import { useCart } from "@/lib/cart/store";

const ENDPOINT = "/api/cart";
const PUSH_DEBOUNCE_MS = 1000;

/**
 * Keeps the shopping cart alive on phones that kill backgrounded pages.
 *
 * Problem: on Android (worst in the Instagram/Facebook/TikTok in-app
 * browsers) taking a phone call, or switching to WhatsApp, can discard
 * the page and its storage — the customer returns to an empty cart.
 *
 * What this does, on top of the zustand localStorage persistence:
 *  1. Mirrors the cart to the server (/api/cart), keyed by the anonymous
 *     capitres_vid cookie: debounced on change, and flushed immediately
 *     (sendBeacon / keepalive) the moment the page is hidden, which is
 *     the last moment a mobile browser reliably lets us run code.
 *  2. On load, if the browser's own copy is empty but the server has one,
 *     restores it.
 *  3. When the page returns to the foreground, re-writes the in-memory cart
 *     to browser storage in case it was cleared while backgrounded.
 *
 * Nothing is pushed until the restore check has finished, so an empty
 * just-loaded cart can never overwrite the saved one. Renders nothing.
 */
export default function CartPersistence() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let ready = false;
    let lastSent = "";
    let disposed = false;

    const snapshot = () => {
      const { lines, promoCode } = useCart.getState();
      return JSON.stringify({ lines, promoCode });
    };

    const push = (flush: boolean) => {
      if (!ready) return;
      clearTimeout(timer);
      const body = snapshot();
      if (body === lastSent) return;
      lastSent = body;
      if (flush && typeof navigator.sendBeacon === "function") {
        if (navigator.sendBeacon(ENDPOINT, new Blob([body], { type: "application/json" }))) return;
      }
      fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {
        lastSent = ""; // let the next change retry
      });
    };

    const schedule = () => {
      if (!ready) return;
      clearTimeout(timer);
      timer = setTimeout(() => push(false), PUSH_DEBOUNCE_MS);
    };

    async function init() {
      if (useCart.getState().lines.length === 0) {
        try {
          const res = await fetch(ENDPOINT, { cache: "no-store" });
          if (res.status === 200 && !disposed) {
            const data = (await res.json()) as {
              lines?: ReturnType<typeof useCart.getState>["lines"];
              promoCode?: string;
            };
            // The shopper may have added something while we were fetching —
            // never clobber that with an older server copy.
            if (data.lines?.length && useCart.getState().lines.length === 0) {
              useCart.setState({ lines: data.lines, promoCode: data.promoCode });
              void useCart.getState().revalidatePromo();
            }
          }
        } catch {
          // offline / no backup — carry on with an empty cart
        }
      }
      if (disposed) return;
      ready = true;
      // Empty-and-nothing-to-restore needs no write; a non-empty cart is
      // pushed once so the server copy's freshness (30-day expiry) resets.
      lastSent = useCart.getState().lines.length === 0 ? snapshot() : "";
      push(false);
    }

    const start = () => void init();
    let unsubHydration: (() => void) | undefined;
    if (useCart.getState().hasHydrated) {
      start();
    } else {
      unsubHydration = useCart.subscribe((s) => {
        if (s.hasHydrated) {
          unsubHydration?.();
          unsubHydration = undefined;
          start();
        }
      });
    }

    const unsubChanges = useCart.subscribe((state, prev) => {
      if (state.lines !== prev.lines || state.promoCode !== prev.promoCode) schedule();
    });

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        push(true);
      } else if (useCart.getState().hasHydrated) {
        // Back in the foreground: setState re-runs the persist middleware's
        // write, restoring the browser copy if it was wiped meanwhile.
        useCart.setState((s) => ({ lines: s.lines }));
      }
    };
    const onPageHide = () => push(true);

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      disposed = true;
      clearTimeout(timer);
      unsubHydration?.();
      unsubChanges();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, []);

  return null;
}
