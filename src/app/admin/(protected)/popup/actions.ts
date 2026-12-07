"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/admin/permissions";
import { logAdminActivity } from "@/lib/admin/activity";
import { savePopupSettings } from "@/lib/popup/settings";
import { cleanPopupSettings, type PopupSettings } from "@/lib/popup/types";

export interface SaveResult { ok: boolean; error?: string }

/** Saves the popup settings (one new row in the existing records table). Touches no customer or product data. */
export async function savePopup(input: PopupSettings): Promise<SaveResult> {
  await requirePermission("promo_codes");
  const next = cleanPopupSettings(input as unknown as Record<string, unknown>);
  try {
    await savePopupSettings(next);
  } catch {
    return { ok: false, error: "Could not save. Try again in a moment." };
  }
  await logAdminActivity(`Signup popup: ${next.enabled ? "ON" : "OFF"}, ${next.percent}% off, look "${next.design}", after ${next.delaySeconds}s`).catch(() => {});
  revalidatePath("/admin/popup");
  return { ok: true };
}
