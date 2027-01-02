"use client";

import { useSyncExternalStore } from "react";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import { rejectAnalytics } from "@/lib/analytics/consent";

/**
 * Minimal, monochrome cookie notice, answered once. Accept changes nothing;
 * Reject stops analytics and ad tracking for this browser (see
 * lib/analytics/consent.ts). The shop itself works the same either way.
 *
 * Copy is carried locally in all three site languages rather than in the
 * shared next-intl message files, so the translation catalogue is left
 * untouched while the bar still speaks the active locale.
 */

const KEY = "capitres-cookie-notice";

const listeners = new Set<() => void>();
function emitDismissed() {
  listeners.forEach((l) => l());
}

function useDismissed(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => {
      try {
        return window.localStorage.getItem(KEY) !== null;
      } catch {
        return true;
      }
    },
    () => true, // server: render nothing until the client confirms state
  );
}

type Copy = { text: string; accept: string; reject: string; more: string };

const COPY: Record<string, Copy> = {
  en: {
    text: "We use cookies to power the shop and understand how it is used.",
    accept: "Accept",
    reject: "Reject",
    more: "Privacy Policy",
  },
  ar: {
    text: "نستخدم ملفات تعريف الارتباط لتشغيل المتجر وفهم كيفية استخدامه.",
    accept: "موافق",
    reject: "رفض",
    more: "سياسة الخصوصية",
  },
  ku: {
    text: "ئێمە کووکی بەکاردەهێنین بۆ کارپێکردنی فرۆشگاکە و تێگەیشتن لە بەکارهێنانی.",
    accept: "ڕازیم",
    reject: "ڕەتکردنەوە",
    more: "سیاسەتی تایبەتمەندی",
  },
};

export default function CookieNotice() {
  const locale = useLocale();
  const dismissed = useDismissed();
  const copy = COPY[locale] ?? COPY.en;

  if (dismissed) return null;

  function answer(ok: boolean) {
    if (!ok) rejectAnalytics();
    try {
      window.localStorage.setItem(KEY, ok ? "1" : "0");
    } catch {
      /* storage blocked — dismiss for this session only */
    }
    emitDismissed();
  }

  return (
    <div
      role="region"
      aria-label={copy.more}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-paper/15 bg-ink text-paper"
    >
      <div className="container-x flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
        <p className="max-w-2xl text-sm text-paper/80">
          {copy.text}{" "}
          <Link
            href="/privacy"
            className="link-underline font-semibold text-paper"
          >
            {copy.more}
          </Link>
        </p>
        <div className="flex shrink-0 gap-3">
          <button
            type="button"
            data-no-track
            onClick={() => answer(false)}
            className="btn flex-1 border border-paper/50 text-paper hover:border-paper sm:flex-none"
          >
            {copy.reject}
          </button>
          <button
            type="button"
            onClick={() => answer(true)}
            className="btn btn-paper flex-1 sm:flex-none"
          >
            {copy.accept}
          </button>
        </div>
      </div>
    </div>
  );
}
