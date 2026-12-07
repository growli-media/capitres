"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/admin/permissions";
import { currentActorName, logAdminActivity } from "@/lib/admin/activity";
import { saveRates } from "@/lib/fx";

export interface SaveResult { ok: boolean; error?: string }

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Saves new exchange rates (one new row in the existing records table). Changes how prices are converted from now on;
 * it does not change any saved order, product or customer. */
export async function saveExchangeRates(input: { usd: number; eur: number }): Promise<SaveResult> {
  await requirePermission("products");
  const usd = round2(Number(input.usd));
  const eur = round2(Number(input.eur));
  if (!Number.isFinite(usd) || usd < 500 || usd > 5000) return { ok: false, error: "The dollar rate must be between 500 and 5,000 IQD." };
  if (!Number.isFinite(eur) || eur < 500 || eur > 6000) return { ok: false, error: "The euro rate must be between 500 and 6,000 IQD." };
  try {
    await saveRates({ usd, eur }, await currentActorName().catch(() => "Admin"));
  } catch {
    return { ok: false, error: "Could not save. Try again in a moment." };
  }
  await logAdminActivity(`Exchange rates: 1 USD = ${usd} IQD, 1 EUR = ${eur} IQD`).catch(() => {});
  revalidatePath("/", "layout");
  return { ok: true };
}
