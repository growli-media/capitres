import type { Metadata } from "next";
import { requirePermission } from "@/lib/admin/permissions";
import { catalog } from "@/lib/catalog";
import { toOfferProduct } from "@/components/preorder/offer-product";
import { getPopupSettings } from "@/lib/popup/settings";
import PopupSettingsForm from "./PopupSettingsForm";

export const metadata: Metadata = { title: "Signup popup" };
export const dynamic = "force-dynamic";

export default async function PopupAdminPage() {
  await requirePermission("promo_codes");
  const settings = await getPopupSettings();
  const all = await catalog.getProducts().catch(() => []);
  const sample = all.find((p) => !p.giftCard && p.variants.some((v) => v.stock > 0));
  const o = sample ? toOfferProduct(sample) : null;
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Signup popup</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          A discount for an email. It shows once per visit on a product page (never on the home page) with that product&apos;s photo.
        </p>
      </div>
      <PopupSettingsForm initial={settings} sample={o ? { name: o.title.en, image: o.image } : null} />
    </div>
  );
}
