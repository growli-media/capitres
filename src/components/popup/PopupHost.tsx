"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import SignupPopup, { type FieldMode, type PopupDesign, type PopupLang } from "./SignupPopup";
import { trackVisitEvent } from "@/lib/analytics/track-visit";
import { useCart } from "@/lib/cart/store";
import { metaIdentify } from "@/lib/analytics/meta";
import { trackLead } from "@/lib/analytics/track";

interface Config {
  enabled: boolean;
  design: PopupDesign;
  delaySeconds: number;
  percent: number;
  emailMode: FieldMode;
  phoneMode: FieldMode;
  shopPages: boolean;
  productName: Record<string, string> | null;
  image: string | null;
}

const SEEN = "capitres_popup_seen"; // the page it last showed on, this visit only (so closing it keeps it away from that page)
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
  const lang = ((path.match(/^\/(en|ar|ku)/)?.[1]) ?? "en") as PopupLang;
  const where = pageKind(path);
  const slug = where?.kind === "product" ? where.slug : null;
  const key = where ? `${where.kind}:${slug ?? ""}` : "";

  useEffect(() => {
    // Keeps coming back until the visitor signs up (DONE), but never twice on the same page: closing it keeps it away from
    // that page. Another product, or a later visit, brings it back.
    if (!where || get(localStorage, DONE) || get(sessionStorage, SEEN) === key) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    fetch(`/api/popup${slug ? `?slug=${encodeURIComponent(slug)}` : ""}`)
      .then((r) => (r.ok ? (r.json() as Promise<Config>) : null))
      .then((c) => {
        if (cancelled || !c || !c.enabled) return;
        if (where.kind === "shop" && !c.shopPages) return;
        timer = setTimeout(() => {
          if (cancelled || get(localStorage, DONE) || get(sessionStorage, SEEN) === key) return;
          set(sessionStorage, SEEN, key);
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
      metaIdentify({ email, phone });
      trackLead("signup-popup");
      void applyPromo(code); // the code is already in the cart when they start shopping
      return code;
    } catch {
      return null;
    }
  };

  return (
    <div className="fixed inset-0 z-[90]">
      <SignupPopup design={cfg.design} lang={lang} mode={{ email: cfg.emailMode ?? "required", phone: cfg.phoneMode ?? "off" }} percent={cfg.percent} image={cfg.image} productName={name} onSubmit={submit} onClose={close} />
    </div>
  );
}
