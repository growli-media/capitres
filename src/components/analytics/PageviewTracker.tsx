"use client";

import { Suspense, useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { pageview, trackMetaPageView, trackViewCategory } from "@/lib/analytics/track";

function TrackRouteChanges() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const first = useRef(true);
  const lastPath = useRef("");

  useEffect(() => {
    const query = searchParams.toString();
    pageview(query ? `${pathname}?${query}` : pathname);
  }, [pathname, searchParams]);

  // Meta: the Pixel counts the first load itself; every later page change is ours to report.
  // Also tells Meta which kind of page it was (collection, shop category, set, pre-order…).
  useEffect(() => {
    if (first.current) first.current = false;
    else if (lastPath.current !== pathname) trackMetaPageView();
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    const parts = pathname.split("/").filter(Boolean).slice(1); // drop the locale
    if (parts[0] === "collections" && parts[1]) trackViewCategory("collection", parts[1]);
    else if (parts[0] === "sets" && parts[1]) trackViewCategory("set", parts[1]);
    else if (parts[0] === "shop") trackViewCategory(searchParams.get("category") ? "category" : "shop", searchParams.get("category") ?? "all");
    else if (parts[0] === "gift-cards") trackViewCategory("gift-cards", "gift-cards");
    else if (parts[0] === "o") trackViewCategory("pre-order", "pre-order");
  }, [pathname, searchParams]);

  return null;
}

/** GA4's own auto-pageview only fires on the very first hard load — every
 * client-side route change after that needs an explicit page_view event,
 * or "time on page" / session data silently stops reflecting navigation. */
export default function PageviewTracker() {
  return (
    <Suspense fallback={null}>
      <TrackRouteChanges />
    </Suspense>
  );
}
