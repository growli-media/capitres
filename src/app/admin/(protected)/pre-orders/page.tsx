import type { Metadata } from "next";
import { CheckCircle, CurrencyCircleDollar, Eye, FileXls, LinkSimple, UploadSimple } from "@phosphor-icons/react/dist/ssr";
import { glassCard } from "../../glass";
import PreOrderTool from "./PreOrderTool";
import { catalog } from "@/lib/catalog";
import { toOfferProduct } from "@/components/preorder/offer-product";
import { getSession } from "@/lib/admin/auth";
import { getUserById } from "@/lib/admin/users";
import { getDepositDefault, listPreorderLinks } from "@/lib/preorder/store";
import { sql } from "@/lib/db/client";
import AddDropProduct from "./AddDropProduct";
import { IRAQ90_SLUG } from "@/components/preorder/iraq90-config";

export const metadata: Metadata = { title: "Pre-orders" };
export const dynamic = "force-dynamic";

export default async function PreOrdersPage() {
  const overview = await listPreorderLinks().catch(() => ({ rows: [], sent: 0, opened: 0, ordered: 0, revenue: 0 }));
  const STATS = [
    { icon: LinkSimple, label: "Links sent", value: String(overview.sent), note: "all time" },
    { icon: Eye, label: "Opened", value: overview.sent ? `${Math.round((overview.opened / overview.sent) * 100)}%` : "0%", note: `${overview.opened} of ${overview.sent}` },
    { icon: CheckCircle, label: "Pre-orders placed", value: String(overview.ordered), note: overview.sent ? `${Math.round((overview.ordered / overview.sent) * 100)}% of sent` : "of sent" },
    { icon: CurrencyCircleDollar, label: "Pre-order revenue", value: `IQD ${overview.revenue.toLocaleString("en-US")}`, note: "paid orders with a link code", amount: true },
  ];
  // Read-only: the live catalogue, so the preview and the product picker use your real products.
  const catalogue = await catalog.getProducts().catch(() => []);
  // Hidden (unpublished) products can still be sold through a private link, so they are offered here too, marked as hidden.
  const hiddenRows = await sql<{ slug: string }[]>`select slug from products where archived = true`.catch(() => []);
  const hidden = (await Promise.all(hiddenRows.map((r) => catalog.getProduct(r.slug).catch(() => undefined)))).filter((p): p is NonNullable<typeof p> => !!p && !p.giftCard);
  const products = [...catalogue.filter((p) => !p.giftCard).map(toOfferProduct), ...hidden.map((p) => ({ ...toOfferProduct(p), hidden: true }))];
  const hasDrop = products.some((p) => p.slug === IRAQ90_SLUG);

  // The name field starts with whoever is signed in (first name only); they can change it to preview any customer.
  const session = await getSession().catch(() => null);
  const me = session && session.kind === "user" ? await getUserById(session.id).catch(() => null) : null;
  const defaultName = me?.firstName?.trim() ?? "";
  const depositDefault = await getDepositDefault();

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Pre-orders</h1>
      <p className="mt-1 max-w-3xl text-sm text-slate-500 dark:text-slate-400">
        Private links for one customer each. A link is saved, closes by itself after the days you choose, and comes with
        its own discount code that works once. Eight of the looks (Classic, Stadium, Poster, Pitch, Gazette, Vault and the two Drop looks) take the order right on the page: the deposit is paid through Wayl and the rest on delivery. Noir, Atelier and Matchday send the customer to the shop with the discount already applied instead.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {STATS.map((s) => (
          <div key={s.label} className={`${glassCard} !rounded-[28px] p-5`}>
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
              <s.icon size={16} />
              <span className="text-xs font-medium tracking-wide uppercase">{s.label}</span>
            </div>
            <p className={`${s.amount ? "amt " : ""}mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100`}>{s.value}</p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{s.note}</p>
          </div>
        ))}
      </div>

      {/* Import */}
      <section className={`${glassCard} mt-6 flex flex-wrap items-center gap-5 p-5`}>
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#1B3445]/10 text-[#2A4A61] dark:bg-[#8FC7EF]/15 dark:text-[#8FC7EF]">
          <FileXls size={26} />
        </span>
        <div className="min-w-[14rem] flex-1">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Import customers from Wayl</h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Upload the Wayl customer sheet (Excel) and a private link is created for every phone number in it.
            Coming later: the upload is switched off until this feature goes live.
          </p>
        </div>
        <button type="button" disabled className="flex h-11 shrink-0 cursor-not-allowed items-center gap-2 rounded-full bg-[#1B3445]/50 px-6 text-sm font-semibold text-white">
          <UploadSimple size={16} /> Upload Excel sheet
        </button>
      </section>

      {!hasDrop && (
        <section className={`${glassCard} mt-6 flex flex-wrap items-center gap-5 p-5`}>
          <div className="min-w-[14rem] flex-1">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Iraq &apos;90 V2 jacket</h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Adds the jacket as a hidden product: it is not in the shop and cannot be found, it can only be sold through a private pre-order link. Price 75,000 IQD, sizes S to XL, 20 of each (change it in Products). Nothing that already exists is touched.
            </p>
          </div>
          <AddDropProduct />
        </section>
      )}

      <div className="mt-6">
        <PreOrderTool products={products} rows={overview.rows} defaultName={defaultName} depositDefault={depositDefault} />
      </div>
    </div>
  );
}
