"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/admin/auth";
import { logAdminActivity } from "@/lib/admin/activity";
import { catalog } from "@/lib/catalog";
import type { Category } from "@/lib/catalog/types";
import { createProduct, slugExists } from "@/lib/admin/products";
import { IRAQ90_SLUG } from "@/components/preorder/iraq90-config";
import { requirePermission } from "@/lib/admin/permissions";
import { createPreorderLink, revokePreorderLink, setDepositDefault } from "@/lib/preorder/store";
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
    await setDepositDefault(link.deposit).catch(() => {});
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

const DROP_SLUG = IRAQ90_SLUG;

/** One click: adds the Iraq '90 V2 jacket as a HIDDEN product (not in the shop, not searchable), so it can only be
 * sold through private pre-order links. Adds one new product and its four sizes. Never touches an existing product,
 * customer or order, and does nothing if the product is already there. */
export async function createDropProduct(): Promise<{ ok: boolean; message: string }> {
  await requirePermission("products");
  if (await slugExists(DROP_SLUG)) return { ok: true, message: "Already added." };
  const img = (n: string, alt: string) => ({ url: `/drop/iraq90/${n}.webp`, altEn: alt, altAr: alt, altKu: alt });
  const alt = "Iraq '90 V2 jacket";
  try {
    await createProduct({
      slug: DROP_SLUG,
      titleEn: "Iraq '90 V2 Jacket",
      titleAr: "جاكيت العراق ٩٠ V2",
      titleKu: "جاکێتی عێراق ٩٠ V2",
      descriptionEn: "The qualifier jacket, cut wider. Oversized boxy fit with a dropped shoulder and a 10.5 cm high funnel collar. 180–210 GSM taffeta nylon, piece-dyed after sewing, lined in black Bemberg.",
      descriptionAr: "نفس جاكيت التأهل. بقصّة أعرض. Oversized Boxy بكتف نازل ويياقة Funnel عالية ١٠٫٥ سم. نايلون تفتا 180–210 GSM مصبوغ بعد الخياطة، وبطانة Bemberg سودة.",
      descriptionKu: "هەمان جاکێتی کوالیفایەر. بە بڕینێکی فراوانتر. Oversized Boxy بە شانی کەوتوو و یاقەی بەرزی Funnel. نایلۆنی تافتا 180–210 GSM، دوای دروومان ڕەنگکراوە، و بەتانییەکی ڕەشی Bemberg.",
      detailsEn: ["Fabric: 100% taffeta nylon, 180–210 GSM, piece-dyed after sewing", "Lining: black Bemberg (Cupro), with an inside pocket", "Zip: two-way, matte black, full storm flap with hidden snaps", "Fit: oversized boxy, dropped shoulder, for men and women"],
      detailsAr: ["القماش: نايلون تفتا ١٠٠٪، 180–210 GSM، مصبوغ بعد الخياطة", "البطانة: Bemberg (Cupro) سودة، وجيب داخلي", "السحّاب: يفتح من الطرفين، أسود مطفي، وفوقه غطاء كامل بكبسات مخفية", "القصّة: Oversized Boxy، الكتف نازل، للشباب والبنات"],
      detailsKu: ["قوماش: نایلۆنی تافتا ١٠٠٪، 180–210 GSM، دوای دروومان ڕەنگکراوە", "بەتانی: Bemberg (Cupro)ی ڕەش، و گیرفانی ناوەوە", "زیپ: لە هەردوو لاوە دەکرێتەوە، ڕەشی مات، لەسەری داپۆشەری تەواو", "بڕین: Oversized Boxy، شانی کەوتوو، بۆ کوڕ و کچ"],
      category: "outerwear" as Category,
      gender: "unisex",
      priceAmount: 75000,
      compareAtAmount: null,
      priceAmountUsdCents: null,
      compareAtAmountUsdCents: null,
      priceAmountEurCents: null,
      compareAtAmountEurCents: null,
      colors: [{ hex: "#0d0d0d", nameEn: "Black / Red / White", nameAr: "أسود / أحمر / أبيض", nameKu: "ڕەش / سوور / سپی" }],
      images: [img("front", alt), img("back", alt), img("model", alt), img("side", alt), img("shoulder", alt), img("chest", alt), img("iraq", alt), img("logo", alt), img("panel", alt), img("tag", alt), img("cuffs", alt), img("hem", alt), img("collar", alt), img("zip", alt)],
      sizeChart: [
        { size: "S", chest: 60, length: 66, sleeve: 82 },
        { size: "M", chest: 64, length: 68, sleeve: 83.5 },
        { size: "L", chest: 68, length: 70, sleeve: 85 },
        { size: "XL", chest: 72, length: 72, sleeve: 86.5 },
      ],
      collectionSlugs: [],
      relatedProductSlugs: [],
      isNew: false,
      featured: false,
      giftcardDenominations: null,
      variants: [{ size: "S", stock: 20 }, { size: "M", stock: 20 }, { size: "L", stock: 20 }, { size: "XL", stock: 20 }],
      archived: true,
    });
  } catch {
    return { ok: false, message: "Could not add it. Nothing was changed." };
  }
  await logAdminActivity(`Added hidden product "Iraq '90 V2 Jacket" for pre-orders`).catch(() => {});
  revalidatePath("/admin/pre-orders");
  revalidatePath("/admin/products");
  return { ok: true, message: "Added. It is hidden from the shop." };
}
