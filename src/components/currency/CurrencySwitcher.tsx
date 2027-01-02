"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { CaretDown, CaretRight, CurrencyCircleDollar } from "@phosphor-icons/react";
import type { Currency } from "@/lib/catalog/types";
import { useCurrency } from "./CurrencyProvider";

const CURRENCIES: Currency[] = ["IQD", "USD", "EUR"];

/**
 * Currency menu — modeled directly on LanguageSwitcher (same tone/layout
 * split, same trigger + panel structure). Unlike the locale switcher,
 * switching here never navigates: every product already carries all three
 * currencies' prices to the client, so this is a pure client-side
 * re-render via CurrencyProvider.
 */
export default function CurrencySwitcher({
  tone = "ink",
  layout = "dropdown",
  placement = "down",
}: {
  tone?: "ink" | "paper" | "inherit";
  layout?: "dropdown" | "inline";
  /** "up" opens the menu above the button: used in the footer, where there is no room below it. */
  placement?: "down" | "up";
}) {
  const { currency, setCurrency } = useCurrency();
  const t = useTranslations("a11y");
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function switchTo(next: Currency) {
    setOpen(false);
    setCurrency(next);
  }

  const toneClasses =
    tone === "inherit" ? "hover:opacity-60" : tone === "paper" ? "text-paper hover:text-white" : "text-ink hover:text-ash";

  const trigger = (
    <button
      type="button"
      onClick={() => setOpen((v) => !v)}
      aria-expanded={open}
      aria-label={`${t("selectCurrency")}: ${currency}`}
      // currency starts as the "IQD" SSR default and is corrected from the
      // visitor's saved cookie right after mount (see CurrencyProvider) —
      // a deliberate, expected first-paint difference (the alternative,
      // reading the cookie server-side, would force this statically
      // generated layout dynamic on every request). suppressHydrationWarning
      // tells React that's fine instead of discarding and regenerating the
      // whole Header subtree over it, which was otherwise resetting
      // sibling UI state (the mobile menu, form selects) on every load for
      // any visitor whose saved currency isn't IQD.
      suppressHydrationWarning
      className={`flex min-h-11 cursor-pointer items-center gap-1.5 px-2 text-sm font-semibold transition-colors ${toneClasses}`}
    >
      <CurrencyCircleDollar size={18} aria-hidden="true" />
      <span className="uppercase" suppressHydrationWarning>
        {currency}
      </span>
      {layout === "inline" ? (
        <CaretRight
          size={12}
          aria-hidden="true"
          className={`transition-transform duration-200 rtl:-scale-x-100 ${open ? "rotate-180" : ""}`}
        />
      ) : (
        <CaretDown
          size={12}
          aria-hidden="true"
          className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      )}
    </button>
  );

  if (layout === "inline") {
    const others = CURRENCIES.filter((c) => c !== currency);
    return (
      <div ref={rootRef} className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {trigger}
        {open && (
          <ul
            aria-label={t("selectCurrency")}
            className="flex flex-wrap items-center gap-x-5 gap-y-2"
          >
            {others.map((c) => (
              <li key={c}>
                <button
                  type="button"
                  onClick={() => switchTo(c)}
                  className={`flex min-h-11 cursor-pointer items-center text-sm font-semibold transition-colors ${toneClasses}`}
                >
                  {c}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  return (
    <div ref={rootRef} className="relative">
      {trigger}

      {open && (
        <ul
          aria-label={t("selectCurrency")}
          className={`absolute z-50 ${placement === "up" ? "start-0" : "end-0"} w-28 border border-line bg-paper py-1 shadow-xl ${placement === "up" ? "bottom-full mb-2" : "top-full mt-2"}`}
        >
          {CURRENCIES.map((c) => (
            <li key={c}>
              <button
                type="button"
                aria-current={c === currency ? "true" : undefined}
                onClick={() => switchTo(c)}
                className={`flex min-h-11 w-full cursor-pointer items-center justify-between px-4 text-sm transition-colors hover:bg-studio ${
                  c === currency ? "font-bold text-ink" : "text-ink"
                }`}
              >
                <span>{c}</span>
                {c === currency && <span aria-hidden="true">•</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
