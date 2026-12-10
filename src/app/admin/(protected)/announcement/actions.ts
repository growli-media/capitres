"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/admin/permissions";
import { logAdminActivity } from "@/lib/admin/activity";
import { cleanAnnouncement, type Announcement } from "@/lib/announcement/shared";
import { saveAnnouncement } from "@/lib/announcement/store";

export interface SaveResult { ok: boolean; error?: string }

/** Saves the announcement bar (one new row in the records table). The storefront picks it up within about 30 seconds. */
export async function saveBar(input: Announcement): Promise<SaveResult> {
  await requirePermission("promo_codes");
  const a = cleanAnnouncement(input as unknown as Record<string, unknown>);
  if (a.enabled && !a.text.en && !a.accent.en) return { ok: false, error: "Write what the bar says first." };
  if (a.linkType !== "none" && !a.linkValue) return { ok: false, error: "Pick where the bar links to, or choose “No link”." };
  if (a.countdownLocal && Number.isNaN(Date.parse(`${a.countdownLocal}:00+03:00`))) return { ok: false, error: "The countdown date is not valid." };
  try {
    await saveAnnouncement(a);
  } catch {
    return { ok: false, error: "Could not save. Try again in a moment." };
  }
  await logAdminActivity(`Announcement bar: ${a.enabled ? "ON" : "OFF"} "${a.text.en}"`).catch(() => {});
  revalidatePath("/", "layout");
  return { ok: true };
}
