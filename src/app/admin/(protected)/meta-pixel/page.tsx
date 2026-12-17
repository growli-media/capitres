import type { Metadata } from "next";
import { requirePermission } from "@/lib/admin/permissions";
import { getPixelFresh } from "@/lib/tracking/meta-pixel";
import PixelForm from "./PixelForm";

export const metadata: Metadata = { title: "Meta Pixel" };
export const dynamic = "force-dynamic";

export default async function MetaPixelPage() {
  await requirePermission("promo_codes");
  const initial = await getPixelFresh();
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Meta Pixel</h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-600 dark:text-slate-400">
          Connects the shop to your Facebook and Instagram ads. Paste the Pixel ID, switch it on, and the shop reports visits, product views, add to cart, checkout and purchases to Meta.
        </p>
      </div>
      <PixelForm initial={initial} />
    </div>
  );
}
