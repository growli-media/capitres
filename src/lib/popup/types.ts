import type { PopupDesign } from "@/components/popup/SignupPopup";

/** What the dashboard controls. Off by default, so nothing shows until someone switches it on. */
export interface PopupSettings {
  enabled: boolean;
  design: PopupDesign;
  /** Seconds after the page opens before the popup appears. */
  delaySeconds: number;
  /** Discount given for signing up (1 to 50). */
  percent: number;
  /** Also ask for a WhatsApp number (optional for the visitor). */
  askPhone: boolean;
  /** Also show on shop and collection pages, not only product pages. The home page never shows it. */
  shopPages: boolean;
  /** Days the code stays valid. */
  validDays: number;
}

export const DEFAULT_POPUP: PopupSettings = {
  enabled: false,
  design: "classic",
  delaySeconds: 8,
  percent: 10,
  askPhone: false,
  shopPages: false,
  validDays: 30,
};

const DESIGNS: PopupDesign[] = ["classic", "corner", "noir", "sheet", "card"];

const clamp = (n: unknown, min: number, max: number, fallback: number) => {
  const v = Math.round(Number(n));
  return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
};

/** Turns anything stored or submitted into a safe settings object. */
export function cleanPopupSettings(raw: Partial<Record<keyof PopupSettings, unknown>> | null | undefined): PopupSettings {
  const r = raw ?? {};
  return {
    enabled: r.enabled === true,
    design: DESIGNS.includes(r.design as PopupDesign) ? (r.design as PopupDesign) : DEFAULT_POPUP.design,
    delaySeconds: clamp(r.delaySeconds, 0, 120, DEFAULT_POPUP.delaySeconds),
    percent: clamp(r.percent, 1, 50, DEFAULT_POPUP.percent),
    askPhone: r.askPhone === true,
    shopPages: r.shopPages === true,
    validDays: clamp(r.validDays, 1, 365, DEFAULT_POPUP.validDays),
  };
}
