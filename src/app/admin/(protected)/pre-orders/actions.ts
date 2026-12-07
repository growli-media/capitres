"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/admin/auth";
import { logAdminActivity } from "@/lib/admin/activity";
import { catalog } from "@/lib/catalog";
import { createPreorderLink, revokePreorderLink } from "@/lib/preorder/store";
import { isOfferDesign, type OfferLang } from "@/components/preorder/types";

export type CreateResult = { ok: true; path: string; code: string } | { ok: false; error: string };

const clamp = (n: unknown, min: number, max: number, d: number) => {
  const v = Math.round(Number(n));
  return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : d;
};

/** Creates a private link: saved, expiring, with its own one-use discount code. Touches no existing customer or product data. */
export async function createLink(input: { name: string; phone: string; slug: string; design: string; lang: string; discount: number; days: number; maxQty: number; deposit: number }): Promise<CreateResult> {
  if (!(await getSession())) return { ok: false, error: "Please sign in again." };
  const product = (await catalog.getProduct(input.slug).catch(() => undefined));
  if (!product || product.giftCard) return { ok: false, error: "Choose a product first." };
  if (!isOfferDesign(input.design)) return { ok: false, error: "Choose a look." };
  const lang = (["en", "ar", "ku"].includes(input.lang) ? input.lang : "en") as OfferLang;
  try {
    const link = await createPreorderLink({
      name: String(input.name ?? "").trim().slice(0, 30),
      phone: String(input.phone ?? "").trim().slice(0, 30),
      productSlug: product.slug,
      design: input.design,
      lang,
      discount: clamp(input.discount, 0, 100000, 10000),
      days: clamp(input.days, 1, 30, 7),
      maxQty: clamp(input.maxQty, 1, 10, 3),
      deposit: clamp(input.deposit, 0, 100, 0),
    });
    await logAdminActivity(`Created a private pre-order link for ${link.name || "a customer"} (${product.title.en})`).catch(() => {});
    revalidatePath("/admin/pre-orders");
    return { ok: true, path: `/${lang}/o?c=${link.code}`, code: link.code };
  } catch {
    return { ok: false, error: "Could not create the link. Try again in a moment." };
  }
}

/** Closes a link right away and switches off its discount code. */
export async function closeLink(code: string): Promise<{ ok: boolean }> {
  if (!(await getSession())) return { ok: false };
  const ok = await revokePreorderLink(String(code)).catch(() => false);
  if (ok) await logAdminActivity("Closed a private pre-order link").catch(() => {});
  revalidatePath("/admin/pre-orders");
  return { ok };
}
