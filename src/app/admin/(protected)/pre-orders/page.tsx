import type { Metadata } from "next";
import {
  CheckCircle,
  CurrencyCircleDollar,
  Eye,
  FileXls,
  LinkSimple,
  UploadSimple,
  Wrench,
} from "@phosphor-icons/react/dist/ssr";
import { glassCard } from "../../glass";
import PreOrderTool from "./PreOrderTool";
import { catalog } from "@/lib/catalog";
import { toOfferProduct } from "@/components/preorder/offer-product";
import { getSession } from "@/lib/admin/auth";
import { getUserById } from "@/lib/admin/users";

export const metadata: Metadata = { title: "Pre-orders" };

/** Everything on this page is SAMPLE content (made-up names and numbers) so the finished feature can be seen
 * before it exists. Nothing here reads or writes any real data. */
const STATS = [
  { icon: LinkSimple, label: "Links sent", value: "128", note: "this month" },
  { icon: Eye, label: "Opened", value: "86%", note: "110 of 128" },
  { icon: CheckCircle, label: "Pre-orders placed", value: "47", note: "37% of sent" },
  { icon: CurrencyCircleDollar, label: "Pre-order revenue", value: "IQD 3,415,000", note: "after 10,000 IQD off", amount: true },
];

export default async function PreOrdersPage() {
  // Read-only: the live catalogue, so the preview and the product picker use your real products.
  const catalogue = await catalog.getProducts().catch(() => []);
  const products = catalogue.filter((p) => !p.giftCard).map(toOfferProduct);

  // The name field starts with whoever is signed in (first name only); they can change it to preview any customer.
  const session = await getSession().catch(() => null);
  const me = session && session.kind === "user" ? await getUserById(session.id).catch(() => null) : null;
  const defaultName = me?.firstName?.trim() ?? "";

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Pre-orders</h1>
        <span className="flex items-center gap-1.5 rounded-full bg-red-500/10 px-3 py-1 text-xs font-bold text-red-600 dark:bg-red-400/15 dark:text-red-300">
          <Wrench size={12} weight="bold" /> Under maintenance
        </span>
      </div>
      <p className="mt-1 max-w-3xl text-sm text-slate-500 dark:text-slate-400">
        Private, one-per-customer links tied to a phone number, expiring after a few days, with 10,000 IQD off and a
        fast checkout. <strong className="font-semibold">Everything below is sample content</strong> showing how the
        finished page will look. The numbers and the list are samples. You can already pick a product and a look, preview the customer page, and generate a demo link.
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

      <div className="mt-6">
        <PreOrderTool products={products} defaultName={defaultName} />
      </div>
    </div>
  );
}
