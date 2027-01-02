import { toE164 } from "@/lib/phone";

/** Reads one "WhatsApp number or email" field. Null when it is neither. */
export function parseContact(input: string): { phone: string } | { email: string } | null {
  // Arabic and Persian keyboards type their own digits.
  const v = input
    .trim()
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
  if (v.includes("@")) {
    return v.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? { email: v.toLowerCase() } : null;
  }
  const digits = v.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15 ? { phone: toE164(v) } : null;
}
