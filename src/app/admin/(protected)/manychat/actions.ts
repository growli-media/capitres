"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/admin/permissions";
import { logAdminActivity } from "@/lib/admin/activity";
import { deleteContacts, getContactsByPhone, importRows, recordSend, alreadySent, setOptIn, type ImportSummary } from "@/lib/manychat/store";
import { firstName, normalizePhone, type SheetRow } from "@/lib/manychat/shared";
import { isBroadcastMock, sendBroadcastWhatsApp } from "@/lib/manychat";

const clean = (rows: SheetRow[]): SheetRow[] => (Array.isArray(rows) ? rows : []).slice(0, 20000).map((r) => ({ name: String(r?.name ?? "").slice(0, 80), phone: String(r?.phone ?? "").slice(0, 40) }));

export type ImportResult = { ok: true; summary: ImportSummary } | { ok: false; error: string };

/** Preview (commit false) or save (commit true) a customer sheet. Duplicates, inside the sheet and against everyone already
 * saved, are skipped and counted. */
export async function importSheet(input: { rows: SheetRow[]; optIn: boolean; source: string; commit: boolean }): Promise<ImportResult> {
  await requirePermission("promo_codes");
  try {
    const summary = await importRows(clean(input.rows), { optIn: !!input.optIn, source: String(input.source ?? "").slice(0, 80), commit: !!input.commit });
    if (input.commit) {
      await logAdminActivity(`ManyChat: imported ${summary.added} new contacts (${summary.duplicatesOld + summary.duplicatesFile} duplicates skipped)`).catch(() => {});
      revalidatePath("/admin/manychat");
    }
    return { ok: true, summary };
  } catch {
    return { ok: false, error: "Could not read the sheet. Try again in a moment." };
  }
}

const phones = (list: string[]) => (Array.isArray(list) ? list : []).map((p) => String(p)).filter((p) => normalizePhone(p) === p).slice(0, 20000);

export async function removeContacts(list: string[]): Promise<{ ok: boolean; removed: number }> {
  await requirePermission("promo_codes");
  const p = phones(list);
  if (p.length === 0) return { ok: false, removed: 0 };
  const removed = await deleteContacts(p).catch(() => 0);
  await logAdminActivity(`ManyChat: removed ${removed} contacts`).catch(() => {});
  revalidatePath("/admin/manychat");
  return { ok: true, removed };
}

export async function markAgreed(list: string[]): Promise<{ ok: boolean; count: number }> {
  await requirePermission("promo_codes");
  const p = phones(list);
  const count = p.length ? await setOptIn(p).catch(() => 0) : 0;
  if (count) await logAdminActivity(`ManyChat: marked ${count} contacts as agreed to receive messages`).catch(() => {});
  revalidatePath("/admin/manychat");
  return { ok: count > 0, count };
}

export interface BatchResult { phone: string; status: "sent" | "test" | "failed" | "skipped"; error?: string }

/** Sends one small batch (the page calls this again and again so you can watch the progress). Only people marked as
 * agreed are messaged, and nobody gets the same campaign twice. */
export async function sendBatch(input: { phones: string[]; text: string; campaign: string }): Promise<{ ok: boolean; error?: string; results: BatchResult[] }> {
  await requirePermission("promo_codes");
  const text = String(input.text ?? "").trim().slice(0, 600);
  const campaign = String(input.campaign ?? "").slice(0, 60);
  if (!text || !campaign) return { ok: false, error: "Write the message first.", results: [] };
  const list = phones(input.phones).slice(0, 12);
  const [known, done] = await Promise.all([getContactsByPhone(list), alreadySent(campaign, list)]);
  const results: BatchResult[] = [];
  for (const phone of list) {
    const c = known.get(phone);
    if (!c || !c.optIn) { results.push({ phone, status: "skipped", error: "Has not agreed to receive messages" }); continue; }
    if (done.has(phone)) { results.push({ phone, status: "skipped", error: "Already got this message" }); continue; }
    const body = text.replace(/\{name\}/gi, firstName(c.name) || "").replace(/\s{2,}/g, " ").trim();
    const r = await sendBroadcastWhatsApp({ phone, name: firstName(c.name), text: body });
    await recordSend({ phone, campaign, ok: r.ok, mock: r.mock, error: r.error }).catch(() => {});
    results.push({ phone, status: r.ok ? (r.mock ? "test" : "sent") : "failed", error: r.error });
  }
  return { ok: true, results };
}

export async function manychatStatus(): Promise<{ mock: boolean }> {
  await requirePermission("promo_codes");
  return { mock: isBroadcastMock() };
}
