"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/admin/auth";
import { logAdminActivity } from "@/lib/admin/activity";
import { cleanHubConfig, type HubConfig } from "@/lib/ig/config";
import { saveHubConfig } from "@/lib/ig/store";

export interface SaveResult { ok: boolean; error?: string }

/** Saves the Instagram hub page (one new row in the existing records table). Touches no customer or product data. */
export async function saveHub(input: HubConfig): Promise<SaveResult> {
  if (!(await getSession())) return { ok: false, error: "Please sign in again." };
  const clean = cleanHubConfig(input);
  if (clean.links.length === 0) return { ok: false, error: "Keep at least one button." };
  try {
    await saveHubConfig(clean);
  } catch {
    return { ok: false, error: "Could not save. Try again in a moment." };
  }
  await logAdminActivity(`Instagram hub saved (${clean.links.filter((l) => !l.hidden).length} buttons showing)`).catch(() => {});
  for (const l of ["en", "ar", "ku"]) revalidatePath(`/${l}/ig`);
  return { ok: true };
}
