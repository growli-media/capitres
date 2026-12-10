import type { Metadata } from "next";
import { requirePermission } from "@/lib/admin/permissions";
import { catalog } from "@/lib/catalog";
import { listBundles } from "@/lib/bundles/store";
import { loadRates } from "@/lib/fx";
import { realPrices } from "@/lib/bundles/shared";
import SetsManager, { type AdminProduct } from "./SetsManager";

export const metadata: Metadata = { title: "Sets" };
export const dynamic = "force-dynamic";

export default async function SetsAdminPage() {
  await requirePermission("promo_codes");
  const [bundles, products, rates] = await Promise.all([listBundles(), catalog.getProducts().catch(() => []), loadRates()]);
  const list: AdminProduct[] = products
    .filter((p) => !p.giftCard)
    .map((p) => {
      const f = p.images[0]?.src;
      return {
        slug: p.slug,
        title: p.title.en,
        image: !f ? null : typeof f === "string" ? f : f.src,
        prices: realPrices({ price: p.price.amount, byCurrency: p.priceByCurrency, compareAt: p.compareAtPrice?.amount, compareAtByCurrency: p.compareAtPriceByCurrency }),
      };
    });
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Sets</h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-600 dark:text-slate-400">
          Sell two or more products together for one price. Pick the products, see what they cost apart in all three currencies, then set the set price. The customer sees the normal price crossed out, your set price big, and how much they save. A set can be open to everyone, or only to people with a private link (one for a single customer, or one you share on Instagram). You can also show a popup for a set on the product pages you choose.
        </p>
      </div>
      <SetsManager initial={bundles} products={list} rates={rates} />
    </div>
  );
}
