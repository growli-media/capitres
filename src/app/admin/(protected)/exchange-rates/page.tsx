import type { Metadata } from "next";
import { requirePermission } from "@/lib/admin/permissions";
import { loadRates, listRateHistory } from "@/lib/fx";
import ExchangeRatesForm from "./ExchangeRatesForm";

export const metadata: Metadata = { title: "Exchange rates" };
export const dynamic = "force-dynamic";

export default async function ExchangeRatesPage() {
  await requirePermission("products");
  const rates = await loadRates(true);
  const history = await listRateHistory(15).catch(() => []);
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Exchange rates</h1>
      <p className="mt-1 max-w-3xl text-sm text-slate-500 dark:text-slate-400">
        How many Iraqi dinars one dollar and one euro are worth. Update it whenever the market moves and every price on the website that is converted follows.
      </p>
      <ExchangeRatesForm initial={rates} history={history} />
    </div>
  );
}
