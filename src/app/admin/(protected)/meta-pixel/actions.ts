"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/admin/permissions";
import { logAdminActivity } from "@/lib/admin/activity";
import { cleanPixelId, cleanTestCode, validPixelId, savePixel } from "@/lib/tracking/meta-pixel";

export interface SaveResult { ok: boolean; error?: string }

/** Saves the Meta Pixel ID and on/off switch (one new row in the records table). Live within about 30 seconds. */
export async function savePixelSettings(input: { enabled: boolean; pixelId: string; testCode?: string }): Promise<SaveResult> {
  await requirePermission("promo_codes");
  const pixelId = cleanPixelId(input.pixelId);
  if (!validPixelId(pixelId)) return { ok: false, error: "The Pixel ID is only numbers, for example 2727315034297752." };
  const raw = typeof input.testCode === "string" ? input.testCode.trim() : "";
  const testCode = cleanTestCode(raw);
  if (raw && !testCode) return { ok: false, error: "The test code is letters and numbers only, for example TEST12345." };
  try {
    await savePixel({ enabled: input.enabled === true, pixelId, testCode });
  } catch {
    return { ok: false, error: "Could not save. Try again in a moment." };
  }
  await logAdminActivity(`Meta Pixel: ${input.enabled ? "ON" : "OFF"} ${pixelId}`).catch(() => {});
  revalidatePath("/", "layout");
  return { ok: true };
}
