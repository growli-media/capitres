import type { Metadata } from "next";
import { requirePermission } from "@/lib/admin/permissions";
import { catalog } from "@/lib/catalog";
import { toOfferProduct } from "@/components/preorder/offer-product";
import { getPopupSettings } from "@/lib/popup/settings";
import { getPopupResults } from "@/lib/popup/results";
import PopupSettingsForm from "./PopupSettingsForm";
import PopupResultsCard from "./PopupResultsCard";

export const metadata: Metadata = { title: "Signup popup" };
export const dynamic = "force-dynamic";

export default async function PopupAdminPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requirePermission("promo_codes");
  const { range: rawRange } = await searchParams;
  const range = ["7", "30", "90", "all"].includes(rawRange ?? "") ? (rawRange as string) : "30";
  const [settings, results] = await Promise.all([
    getPopupSettings(),
    getPopupResults(range === "all" ? null : Number(range)).catch(() => null),
  ]);
  const all = await catalog.getProducts().catch(() => []);
  const sample = all.find((p) => !p.giftCard && p.variants.some((v) => v.stock > 0));
  const o = sample ? toOfferProduct(sample) : null;
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Signup popup</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          A discount for an email. It shows on product pages (never on the home page) with that product&apos;s photo. Closing it keeps it away from that page; it comes back on the next product, or on the next visit, until the person signs up.
        </p>
      </div>
      {results && <PopupResultsCard r={results} range={range} />}
      <PopupSettingsForm initial={settings} sample={o ? { name: o.title.en, image: o.image } : null} />
    </div>
  );
}
