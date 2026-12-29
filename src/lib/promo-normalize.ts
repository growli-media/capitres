/** Cleans a promo code the way a person would read it, so a code pasted from WhatsApp, Instagram, a screenshot
 * or a keyboard in another language still works. Safe on the client and the server.
 *
 * It removes: invisible marks (zero-width spaces, left/right-to-left marks, byte-order marks, soft hyphens),
 * every kind of space (also in the middle), quotes and punctuation around the code.
 * It converts: Arabic-Indic and full-width digits/letters to normal ones, fancy dashes and minus signs to "-". */
export function normalizeCode(input: unknown): string {
  if (typeof input !== "string") return "";
  let s = input.normalize("NFKC");
  // Arabic-Indic (٠-٩) and Eastern Arabic-Indic (۰-۹) digits → 0-9 (NFKC leaves these alone).
  s = s.replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x0660));
  s = s.replace(/[\u06F0-\u06F9]/g, (c) => String(c.charCodeAt(0) - 0x06f0));
  // Every dash lookalike → "-".
  s = s.replace(/[\u2010-\u2015\u2212\u058A\u05BE\u2E3A\u2E3B\uFE58\uFE63\uFF0D\u00AD\u0640]/g, (c) => (c === "\u00AD" || c === "\u0640" ? "" : "-"));
  // Invisible formatting marks and all whitespace.
  s = s.replace(/[\p{Cf}\p{Cc}\p{Z}\s\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF]/gu, "");
  s = s.toUpperCase();
  // Keep letters, numbers, "-" and "_" only, and drop anything stuck to the ends ("CODE." / "«CODE»" / "-CODE").
  s = s.replace(/[^\p{L}\p{N}_-]/gu, "");
  return s.replace(/^[-_]+|[-_]+$/g, "");
}
