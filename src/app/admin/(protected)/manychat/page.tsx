import type { Metadata } from "next";
import { requirePermission } from "@/lib/admin/permissions";
import { listContacts } from "@/lib/manychat/store";
import { getDepositDefault } from "@/lib/preorder/store";
import { isBroadcastMock } from "@/lib/manychat";
import ManychatTool from "./ManychatTool";
import { catalog } from "@/lib/catalog";
import { sql } from "@/lib/db/client";
import { toOfferProduct } from "@/components/preorder/offer-product";

export const metadata: Metadata = { title: "ManyChat" };
export const dynamic = "force-dynamic";

export default async function ManychatPage() {
  await requirePermission("promo_codes");
  const contacts = await listContacts().catch(() => []);
  const depositDefault = await getDepositDefault();
  // The products a pre-order link can be made for (hidden ones too, like on the Pre-orders page).
  const catalogue = await catalog.getProducts().catch(() => []);
  const hiddenRows = await sql<{ slug: string }[]>`select slug from products where archived = true`.catch(() => []);
  const hidden = (await Promise.all(hiddenRows.map((r) => catalog.getProduct(r.slug).catch(() => undefined)))).filter((p): p is NonNullable<typeof p> => !!p && !p.giftCard);
  const products = [...catalogue.filter((p) => !p.giftCard).map(toOfferProduct), ...hidden.map((p) => ({ ...toOfferProduct(p), hidden: true }))].map((p) => ({ slug: p.slug, title: p.title.en, image: p.image, price: p.price, hidden: !!p.hidden }));
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">ManyChat</h1>
      <p className="mt-1 max-w-3xl text-sm text-slate-500 dark:text-slate-400">
        Upload a customer sheet (CSV), pick who you want, write a short message and send it on WhatsApp through ManyChat. A number that is already saved is never added twice, so you can upload a new sheet every day.
      </p>
      <div className="mt-6">
        <ManychatTool contacts={contacts} mock={isBroadcastMock()} products={products} depositDefault={depositDefault} />
      </div>
    </div>
  );
}
