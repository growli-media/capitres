import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "@phosphor-icons/react/dist/ssr";
import { ensureExampleDiscount, listDiscounts, type StoredDiscount } from "@/lib/discounts";
import { requirePermission } from "@/lib/admin/permissions";
import { CreatedToast } from "../components/CreatedToast";
import { glassButtonPrimary, glassCard, glassTone } from "../../glass";
import DiscountFlow, { flowParts } from "./DiscountFlow";
import DiscountSwitch from "./DiscountSwitch";

export const metadata: Metadata = { title: "Discounts" };

function statusOf(d: StoredDiscount): { label: string; running: boolean } {
  const now = Date.now();
  if (!d.enabled) return { label: "Switched off", running: false };
  if (d.endsAt && new Date(d.endsAt).getTime() < now) return { label: "Ended", running: false };
  if (d.startsAt && new Date(d.startsAt).getTime() > now) return { label: "Scheduled", running: false };
  return { label: "Running", running: true };
}

export default async function DiscountsPage() {
  await requirePermission("promo_codes");
  await ensureExampleDiscount().catch(() => {});
  const list = await listDiscounts();

  return (
    <div>
      <CreatedToast param="deleted" message="Discount deleted" />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Discounts</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Automatic discounts: no code to type. When a customer&apos;s cart meets the rules, the discount is applied by itself at checkout, and it stops by itself on its end date. For discounts customers type in, use <Link href="/admin/promo-codes" className="font-semibold underline">Promo codes</Link>.
          </p>
        </div>
        <Link href="/admin/discounts/new" className={`flex h-10 shrink-0 cursor-pointer items-center gap-2 px-4 text-sm font-semibold ${glassButtonPrimary}`}>
          <Plus size={16} aria-hidden="true" />
          New discount
        </Link>
      </div>

      {list.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 py-16 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">No discounts yet.</div>
      ) : (
        <div className="space-y-5">
          {list.map((d, i) => {
            const { label: status, running } = statusOf(d);
            return (
              <section key={d.id} className={`p-5 ${glassCard}`}>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/admin/discounts/${d.id}/edit`} className="text-lg font-bold text-slate-900 hover:underline dark:text-slate-100">{d.name}</Link>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${running ? glassTone.success : glassTone.neutral}`}>{status}</span>
                      {i === 0 && <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${glassTone.info}`}>Example: open it to see how it is made</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <DiscountSwitch id={d.id} enabled={d.enabled} />
                    <Link href={`/admin/discounts/${d.id}/edit`} className="text-sm font-semibold text-slate-600 underline dark:text-slate-300">Edit</Link>
                  </div>
                </div>
                <DiscountFlow parts={flowParts(d)} />
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
