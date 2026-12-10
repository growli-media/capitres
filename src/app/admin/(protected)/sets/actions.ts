"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/admin/permissions";
import { logAdminActivity } from "@/lib/admin/activity";
import { catalog } from "@/lib/catalog";
import { cleanBundle, realPrices, sumPrices, type Bundle } from "@/lib/bundles/shared";
import { getBundle, newBundleId, saveBundle } from "@/lib/bundles/store";

export interface SaveSetResult { ok: boolean; error?: string; bundle?: Bundle }

/** Saves a set (one new row in the records table; nothing in products, orders or customers is touched). */
export async function saveSet(input: Bundle): Promise<SaveSetResult> {
  await requirePermission("promo_codes");
  const b = cleanBundle(input as unknown as Record<string, unknown>);
  if (!b.name.en) return { ok: false, error: "Give the set a name." };
  if (b.slugs.length < 2) return { ok: false, error: "Pick at least two products." };
  if (!(b.price.IQD > 0)) return { ok: false, error: "Set the price in IQD." };
  if (!(b.price.USD > 0) || !(b.price.EUR > 0)) return { ok: false, error: "Set the price in USD and EUR too (or press “Fill from IQD”)." };
  const products = await Promise.all(b.slugs.map((s) => catalog.getProduct(s).catch(() => undefined)));
  if (products.some((p) => !p || p.giftCard)) return { ok: false, error: "One of the products was not found." };
  if (b.access === "link" && !b.links.some((l) => l.active)) return { ok: false, error: "Add at least one private link, or make the set public." };
  const normal = sumPrices(products.map((p) => realPrices({ price: p!.price.amount, byCurrency: p!.priceByCurrency, compareAt: p!.compareAtPrice?.amount, compareAtByCurrency: p!.compareAtPriceByCurrency })));
  if (b.price.IQD >= normal.IQD) return { ok: false, error: "The set price has to be lower than the normal total, or there is nothing to save." };
  if (!b.id) b.id = newBundleId();
  else if (!(await getBundle(b.id))) b.id = newBundleId();
  b.popup.slugs = b.popup.slugs.filter(Boolean);
  try {
    await saveBundle(b);
  } catch {
    return { ok: false, error: "Could not save. Try again in a moment." };
  }
  await logAdminActivity(`Set "${b.name.en}": ${b.active ? "ON" : "OFF"}, ${b.slugs.length} products, ${b.price.IQD} IQD`).catch(() => {});
  revalidatePath("/admin/sets");
  return { ok: true, bundle: b };
}

/** Removing a set only hides it (a "removed" row is added); orders already placed are untouched. */
export async function removeSet(id: string): Promise<SaveSetResult> {
  await requirePermission("promo_codes");
  const b = await getBundle(id);
  if (!b) return { ok: true };
  try {
    await saveBundle({ ...b, removed: true, active: false });
  } catch {
    return { ok: false, error: "Could not remove. Try again." };
  }
  await logAdminActivity(`Set "${b.name.en}" removed`).catch(() => {});
  revalidatePath("/admin/sets");
  return { ok: true };
}

/** Adds the "Coach set" example, switched OFF and with no products yet, so it cannot show on the site until you pick
 * the products and turn it on. Safe to press twice. */
export async function addExampleSet(): Promise<SaveSetResult> {
  await requirePermission("promo_codes");
  const existing = await getBundle("coachset");
  if (existing) return { ok: true, bundle: existing };
  const b = cleanBundle({
    id: "coachset",
    name: { en: "Coach set", ar: "Coach set", ku: "Coach set" },
    tagline: { en: "Own the full story", ar: "اقتني القصة الكاملة", ku: "تەواوی چیرۆکەکە بەدەست بهێنە" },
    slugs: [],
    price: { IQD: 125000, USD: 7399, EUR: 6999 },
    active: false,
    access: "public",
  });
  try {
    await saveBundle(b);
  } catch {
    return { ok: false, error: "Could not add. Try again in a moment." };
  }
  await logAdminActivity("Set example \"Coach set\" added (off)").catch(() => {});
  revalidatePath("/admin/sets");
  return { ok: true, bundle: b };
}
