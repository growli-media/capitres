import type { FieldMode, PopupDesign } from "@/components/popup/SignupPopup";

/** What the dashboard controls. Off by default, so nothing shows until someone switches it on. */
export interface PopupSettings {
  enabled: boolean;
  design: PopupDesign;
  /** Seconds after the page opens before the popup appears. */
  delaySeconds: number;
  /** Discount given for signing up (1 to 50). */
  percent: number;
  /** The email field: off, optional or required. */
  emailMode: FieldMode;
  /** The WhatsApp field: off, optional or required. */
  phoneMode: FieldMode;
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
  emailMode: "required",
  phoneMode: "off",
  shopPages: false,
  validDays: 30,
};

const DESIGNS: PopupDesign[] = ["classic", "corner", "noir", "sheet", "card"];

const clamp = (n: unknown, min: number, max: number, fallback: number) => {
  const v = Math.round(Number(n));
  return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
};

const FIELD_MODES: FieldMode[] = ["off", "optional", "required"];

/** The two field choices as stored. Older saved settings only had "ask for WhatsApp" (email required, WhatsApp optional);
 * both fields off makes no sense, so then email stays required. */
export function cleanFieldModes(raw: Record<string, unknown>): { emailMode: FieldMode; phoneMode: FieldMode } {
  const legacy = raw.emailMode === undefined && raw.phoneMode === undefined;
  let emailMode: FieldMode = FIELD_MODES.includes(raw.emailMode as FieldMode) ? (raw.emailMode as FieldMode) : "required";
  let phoneMode: FieldMode = FIELD_MODES.includes(raw.phoneMode as FieldMode) ? (raw.phoneMode as FieldMode) : legacy && raw.askPhone === true ? "optional" : "off";
  if (emailMode === "off" && phoneMode === "off") emailMode = "required";
  if (emailMode === "off" && phoneMode === "optional") phoneMode = "required"; // a lone field must be filled
  if (phoneMode === "off" && emailMode === "optional") emailMode = "required";
  return { emailMode, phoneMode };
}

/** Turns anything stored or submitted into a safe settings object. */
export function cleanPopupSettings(raw: Record<string, unknown> | null | undefined): PopupSettings {
  const r = raw ?? {};
  return {
    enabled: r.enabled === true,
    design: DESIGNS.includes(r.design as PopupDesign) ? (r.design as PopupDesign) : DEFAULT_POPUP.design,
    delaySeconds: clamp(r.delaySeconds, 0, 120, DEFAULT_POPUP.delaySeconds),
    percent: clamp(r.percent, 1, 50, DEFAULT_POPUP.percent),
    ...cleanFieldModes(r),
    shopPages: r.shopPages === true,
    validDays: clamp(r.validDays, 1, 365, DEFAULT_POPUP.validDays),
  };
}
