/** How a product is sold. Stored as the latest "product-mode" record per product (no database change), together with the
 * existing archived flag: Live and Public pre-order are shown in the shop, the rest are not. */
export type ProductMode = "live" | "preorder" | "private" | "hidden" | "archived";

export const PRODUCT_MODES: { id: ProductMode; label: string; note: string }[] = [
  { id: "live", label: "Live", note: "In the shop. Normal buying." },
  { id: "preorder", label: "Public pre-order", note: "In the shop, but the button says Pre-order and the order is marked PRE-ORDER." },
  { id: "private", label: "Private pre-order", note: "Not in the shop. Only sold through private pre-order links." },
  { id: "hidden", label: "Hidden", note: "Not in the shop. Not for sale." },
  { id: "archived", label: "Archived", note: "Off everything, kept for your records." },
];

export const isProductMode = (v: unknown): v is ProductMode => PRODUCT_MODES.some((m) => m.id === v);

/** The effective mode: the archived flag always wins (so the old Archive toggle keeps working). */
export function effectiveMode(archived: boolean, recorded: ProductMode | undefined): ProductMode {
  if (archived) return recorded === "private" || recorded === "hidden" ? recorded : "archived";
  return recorded === "preorder" ? "preorder" : "live";
}
