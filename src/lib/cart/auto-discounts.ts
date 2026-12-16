"use client";

import { useSyncExternalStore } from "react";
import type { AutoDiscount } from "@/lib/commerce/config";

/** The automatic discounts running now (Discounts section of the dashboard), fetched once per page load so the cart
 * and checkout show the same delivery price the server will charge. Until they arrive there are none. */
let current: AutoDiscount[] = [];
let started = false;
const listeners = new Set<() => void>();

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  fetch("/api/discounts")
    .then((r) => (r.ok ? r.json() : null))
    .then((j: { discounts?: AutoDiscount[] } | null) => {
      if (j?.discounts) { current = j.discounts; listeners.forEach((l) => l()); }
    })
    .catch(() => {});
}

const subscribe = (cb: () => void) => { start(); listeners.add(cb); return () => { listeners.delete(cb); }; };
const empty: AutoDiscount[] = [];

export function useAutoDiscounts(): AutoDiscount[] {
  return useSyncExternalStore(subscribe, () => current, () => empty);
}
