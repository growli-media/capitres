"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import SignupPopup, { type PopupDesign, type PopupLang } from "./SignupPopup";
import { trackVisitEvent } from "@/lib/analytics/track-visit";
import { useCart } from "@/lib/cart/store";

interface Config {
  enabled: boolean;
  design: PopupDesign;
  delaySeconds: number;
  percent: number;
  askPhone: boolean;
  shopPages: boolean;
  productName: Record<string, string> | null;
  image: string | null;
}

const SEEN = "capitres_popup_seen"; // this visit only
const DONE = "capitres_popup_done"; // signed up: never again on this device

/** Which kind of page: the popup only ever shows on product pages (and shop pages if the dashboard allows). Never home. */
function pageKind(path: string): { kind: "product"; slug: string } | { kind: "shop" } | null {
  const m = path.match(/^\/(en|ar|ku)\/products\/([^/?#]+)/);
  if (m) return { kind: "product", slug: decodeURIComponent(m[2]) };
  if (/^\/(en|ar|ku)\/(shop|collections)(\/|$)/.test(path)) return { kind: "shop" };
  return null;
}

const get = (s: Storage, k: string) => { try { return s.getItem(k); } catch { return null; } };
const set = (s: Storage, k: string, v: string) => { try { s.setItem(k, v); } catch { /* private mode */ } };

/** The real signup popup. Lives in the site layout, decides on its own whether to appear. */
export default function PopupHost() {
  const path = usePathname() ?? "";
  const applyPromo = useCart((s) => s.applyPromo);
  const [cfg, setCfg] = useState<Config | null>(null);
  const shown = useRef(false);
  const lang = ((path.match(/^\/(en|ar|ku)/)?.[1]) ?? "en") as PopupLang;
  const where = pageKind(path);
  const slug = where?.kind === "product" ? where.slug : null;
  const key = where ? `${where.kind}:${slug ?? ""}` : "";

  useEffect(() => {
    if (!where || shown.current) return;
    if (get(sessionStorage, SEEN) || get(localStorage, DONE)) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    fetch(`/api/popup${slug ? `?slug=${encodeURIComponent(slug)}` : ""}`)
      .then((r) => (r.ok ? (r.json() as Promise<Config>) : null))
      .then((c) => {
        if (cancelled || !c || !c.enabled) return;
        if (where.kind === "shop" && !c.shopPages) return;
        timer = setTimeout(() => {
          if (cancelled || shown.current) return;
          if (get(sessionStorage, SEEN) || get(localStorage, DONE)) return;
          shown.current = true;
          set(sessionStorage, SEEN, "1");
          setCfg(c);
          trackVisitEvent("popup_shown", { path, productSlug: slug ?? undefined });
        }, Math.max(0, c.delaySeconds) * 1000);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (!cfg) return null;
  const name = cfg.productName ? cfg.productName[lang] ?? cfg.productName.en : null;

  const close = () => {
    trackVisitEvent("popup_closed", { path, productSlug: slug ?? undefined });
    setCfg(null);
  };
  const submit = async (email: string, phone: string) => {
    try {
      const res = await fetch("/api/popup/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, phone, locale: lang, slug }),
      });
      if (!res.ok) return null;
      const { code } = (await res.json()) as { code?: string };
      if (!code) return null;
      set(localStorage, DONE, "1");
      trackVisitEvent("popup_signup", { path, productSlug: slug ?? undefined });
      void applyPromo(code); // the code is already in the cart when they start shopping
      return code;
    } catch {
      return null;
    }
  };

  return (
    <div className="fixed inset-0 z-[90]">
      <SignupPopup design={cfg.design} lang={lang} mode={cfg.askPhone ? "email-phone" : "email"} percent={cfg.percent} image={cfg.image} productName={name} onSubmit={submit} onClose={close} />
    </div>
  );
}
