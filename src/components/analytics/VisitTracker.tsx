"use client";

import { Suspense, useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { isPrivatePath, trackVisitEvent } from "@/lib/analytics/track-visit";

/** Short readable name of what was tapped. Never reads input values. */
function labelOf(el: Element): string {
  const own = el.getAttribute("data-track") || el.getAttribute("aria-label") || (el as HTMLElement).innerText || el.getAttribute("title") || "";
  const text = own.replace(/\s+/g, " ").trim().slice(0, 50);
  const href = el.tagName === "A" ? (el as HTMLAnchorElement).getAttribute("href") : null;
  const dest = href && href.startsWith("/") ? href.split("?")[0].slice(0, 50) : href && /^(https?:|tel:|mailto:|https:\/\/wa\.me)/.test(href) ? new URL(href, location.href).hostname || href.split(":")[0] : null;
  return [text || el.tagName.toLowerCase(), dest ? `→ ${dest}` : ""].filter(Boolean).join(" ");
}

function Recorder() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // Seconds really spent on the current page (the tab must be visible).
  const page = useRef({ path: "", since: 0, active: 0, maxScroll: 0, clicks: 0, lastClick: 0 });

  const flush = () => {
    const p = page.current;
    if (!p.path) return;
    const now = performance.now();
    if (p.since) p.active += now - p.since;
    p.since = 0;
    const secs = Math.round(p.active / 1000);
    if (secs > 0) trackVisitEvent("leave", { path: p.path, detail: String(secs) });
    p.active = 0;
  };

  useEffect(() => {
    flush(); // leaving the previous page
    page.current = { path: window.location.pathname, since: document.visibilityState === "visible" ? performance.now() : 0, active: 0, maxScroll: 0, clicks: 0, lastClick: 0 };
    trackVisitEvent("page_view");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, searchParams]);

  useEffect(() => {
    const onVisibility = () => {
      const p = page.current;
      if (document.visibilityState === "hidden") {
        if (p.since) { p.active += performance.now() - p.since; p.since = 0; }
        flush();
        page.current.since = 0;
      } else if (p.path) p.since = performance.now();
    };
    const onHide = () => flush();
    const onScroll = () => {
      const p = page.current;
      if (isPrivatePath(p.path)) return;
      const h = document.documentElement;
      const total = h.scrollHeight - h.clientHeight;
      if (total < 200) return;
      const pct = ((window.scrollY + h.clientHeight) / h.scrollHeight) * 100;
      for (const mark of [25, 50, 75, 100]) {
        if (pct >= mark - 2 && p.maxScroll < mark) {
          p.maxScroll = mark;
          trackVisitEvent("scroll", { detail: String(mark) });
        }
      }
    };
    const onClick = (e: MouseEvent) => {
      const p = page.current;
      const el = (e.target as Element | null)?.closest?.("a,button,[role=button],[data-track]");
      if (!el || p.clicks >= 40) return;
      if (el.closest("[data-no-track]")) return;
      const t = performance.now();
      if (t - p.lastClick < 300) return;
      p.lastClick = t;
      p.clicks += 1;
      trackVisitEvent("click", { detail: labelOf(el) });
    };
    const onSubmit = (e: Event) => {
      const f = e.target as HTMLFormElement | null;
      if (!f || f.tagName !== "FORM") return;
      trackVisitEvent("form_submit", { detail: (f.getAttribute("data-track") || f.id || f.getAttribute("action") || "form").slice(0, 60) });
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onHide);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onHide);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}

/** First-party sibling of PageviewTracker.tsx (GA4) — powers the admin
 * Analytics and Sessions sections' own visit/activity log, independent of any
 * third-party script being configured. Records what each visitor does: pages,
 * taps, scrolling, time on page and form sends (never what they type). */
export default function VisitTracker() {
  return (
    <Suspense fallback={null}>
      <Recorder />
    </Suspense>
  );
}
