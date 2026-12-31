/** Order refs look like CPT-MJ3K9X2A-7QZ1. Pulls one out of any text, so a payment page that appends its own
 * parameters to the return link can never break the lookup. */
export function extractOrderRef(text: string | null | undefined): string | undefined {
  const m = (text ?? "").toUpperCase().match(/CPT-[A-Z0-9]+-[A-Z0-9]+/);
  return m?.[0];
}
