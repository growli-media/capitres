import type { Metadata } from "next";
import { requireDeveloper } from "@/lib/admin/permissions";
import { catalog } from "@/lib/catalog";
import { toOfferProduct } from "@/components/preorder/offer-product";
import { DevHeader } from "../DevParts";
import PopupLab from "./PopupLab";

export const metadata: Metadata = { title: "Signup popup" };
export const dynamic = "force-dynamic";

/** Temporary design lab for the 10% signup popup. Nothing here is stored or sent, and the real site does not show
 * any popup yet: this only previews the options over the real pages inside a phone or browser frame. */
export default async function PopupPage() {
  await requireDeveloper();
  const all = await catalog.getProducts().catch(() => []);
  const products = all
    .filter((p) => !p.giftCard && p.variants.some((v) => v.stock > 0))
    .slice(0, 8)
    .map((p) => {
      const o = toOfferProduct(p);
      return { slug: o.slug, title: o.title.en, image: o.image };
    });
  return (
    <div>
      <DevHeader title="Signup popup" intro="Pick a look and watch it on the real website: the page opens, and a few seconds later the popup arrives. Temporary lab. Nothing is saved, and the live site shows no popup yet." />
      <PopupLab products={products} />
    </div>
  );
}
