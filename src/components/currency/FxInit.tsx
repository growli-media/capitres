"use client";

import { setRates, type Rates } from "@/lib/money";

/** Gives the browser the same exchange rates the server used for this page, before anything below it prices things. */
export default function FxInit({ rates }: { rates: Rates }) {
  setRates(rates);
  return null;
}
