import type { Metadata } from "next";
import { requirePermission } from "@/lib/admin/permissions";
import { catalog } from "@/lib/catalog";
import { listBundles } from "@/lib/bundles/store";
import { getAnnouncementFresh } from "@/lib/announcement/store";
import AnnouncementForm from "./AnnouncementForm";

export const metadata: Metadata = { title: "Announcement bar" };
export const dynamic = "force-dynamic";

export default async function AnnouncementAdminPage() {
  await requirePermission("promo_codes");
  const [initial, products, sets] = await Promise.all([getAnnouncementFresh(), catalog.getProducts().catch(() => []), listBundles()]);
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Announcement bar</h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-600 dark:text-slate-400">
          A slim bar at the top of the shop. Write what it says, pick the colours, add a countdown in Baghdad time, choose what it links to and which pages it shows on. It never shows on the home page unless you turn that on. Switch it off or edit it any time.
        </p>
      </div>
      <AnnouncementForm
        initial={initial}
        products={products.filter((p) => !p.giftCard).map((p) => ({ slug: p.slug, title: p.title.en }))}
        sets={sets.map((s) => ({ id: s.id, name: s.name.en }))}
      />
    </div>
  );
}
