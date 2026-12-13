"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/admin/permissions";
import { logAdminActivity } from "@/lib/admin/activity";
import { catalog } from "@/lib/catalog";
import { createPreorderLink } from "@/lib/preorder/store";
import { isOfferDesign, type OfferLang } from "@/components/preorder/types";
import { campaignLinks, deleteContacts, deleteList, setNames, getContactsByPhone, importRows, recordSend, alreadySent, setOptIn, updateContact, type ImportSummary } from "@/lib/manychat/store";
import { firstName, normalizePhone, type SheetRow } from "@/lib/manychat/shared";
import { isBroadcastMock, sendBroadcastWhatsApp } from "@/lib/manychat";

const clean = (rows: SheetRow[]): SheetRow[] => (Array.isArray(rows) ? rows : []).slice(0, 20000).map((r) => ({ name: String(r?.name ?? "").slice(0, 80), phone: String(r?.phone ?? "").slice(0, 40), segment: String(r?.segment ?? "").slice(0, 40), size: String(r?.size ?? "").slice(0, 40) }));

export type ImportResult = { ok: true; summary: ImportSummary } | { ok: false; error: string };

/** Preview (commit false) or save (commit true) a customer sheet. Duplicates, inside the sheet and against everyone already
 * saved, are skipped and counted. */
export async function importSheet(input: { rows: SheetRow[]; optIn: boolean; source: string; commit: boolean; replace?: boolean }): Promise<ImportResult> {
  await requirePermission("promo_codes");
  try {
    const summary = await importRows(clean(input.rows), { optIn: !!input.optIn, source: String(input.source ?? "").slice(0, 80), commit: !!input.commit, replace: !!input.replace });
    if (input.commit) {
      await logAdminActivity(`ManyChat: imported ${summary.added} new contacts${summary.removed && input.replace ? `, replaced ${summary.removed} old ones` : ""} (${summary.duplicatesOld + summary.duplicatesFile} duplicates skipped)`).catch(() => {});
      revalidatePath("/admin/manychat");
    }
    return { ok: true, summary };
  } catch {
    return { ok: false, error: "Could not read the sheet. Try again in a moment." };
  }
}

export async function removeList(list: string): Promise<{ ok: boolean; removed: number }> {
  await requirePermission("promo_codes");
  if (list !== "iraq" && list !== "abroad") return { ok: false, removed: 0 };
  const removed = await deleteList(list).catch(() => 0);
  await logAdminActivity(`ManyChat: removed the whole ${list} list (${removed} contacts)`).catch(() => {});
  revalidatePath("/admin/manychat");
  return { ok: true, removed };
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

export interface OfferInput { slug: string; design: string; lang: string; discount: number; days: number; maxQty: number; deposit: number }
const num = (n: unknown, min: number, max: number, d: number) => { const v = Math.round(Number(n)); return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : d; };
const SITE = () => (process.env.NEXT_PUBLIC_SITE_URL || "https://capitres.com").replace(/\/$/, "");

/** Sends one small batch (the page calls this again and again so you can watch the progress). Only people marked as
 * agreed are messaged, and nobody gets the same campaign twice. With an `offer`, each person gets their own private
 * pre-order link for the chosen product and look, and {link} in the message becomes that link. */
export async function sendBatch(input: { phones: string[]; text: string; campaign: string; offer?: OfferInput | null }): Promise<{ ok: boolean; error?: string; results: BatchResult[] }> {
  await requirePermission("promo_codes");
  const text = String(input.text ?? "").trim().slice(0, 600);
  const campaign = String(input.campaign ?? "").slice(0, 60);
  if (!text || !campaign) return { ok: false, error: "Write the message first.", results: [] };
  const list = phones(input.phones).slice(0, 12);

  let offer: { slug: string; design: ReturnType<typeof asDesign>; lang: OfferLang; discount: number; days: number; maxQty: number; deposit: number } | null = null;
  if (input.offer) {
    const product = await catalog.getProduct(String(input.offer.slug)).catch(() => undefined);
    const design = asDesign(input.offer.design);
    if (!product || product.giftCard) return { ok: false, error: "Choose a product for the link.", results: [] };
    if (!design) return { ok: false, error: "Choose a look for the link.", results: [] };
    const lang = (["en", "ar", "ku"].includes(input.offer.lang) ? input.offer.lang : "en") as OfferLang;
    offer = { slug: product.slug, design, lang, discount: num(input.offer.discount, 0, 100000, 10000), days: num(input.offer.days, 1, 30, 7), maxQty: num(input.offer.maxQty, 1, 10, 3), deposit: num(input.offer.deposit, 0, 100, 0) };
  }

  const [known, done, oldLinks] = await Promise.all([getContactsByPhone(list), alreadySent(campaign, list), campaignLinks(campaign, list)]);
  const mock = isBroadcastMock();
  const results: BatchResult[] = [];
  for (const phone of list) {
    const c = known.get(phone);
    if (!c || !c.optIn) { results.push({ phone, status: "skipped", error: "Has not agreed to receive messages" }); continue; }
    if (done.has(phone)) { results.push({ phone, status: "skipped", error: "Already got this message" }); continue; }
    let link: string | undefined, code: string | undefined;
    if (offer) {
      try {
        // In test mode no real link (or discount code) is created.
        code = mock ? "TESTLINK0000" : (oldLinks.get(phone) ?? (await createPreorderLink({ name: firstName(c.name).slice(0, 30), phone, productSlug: offer.slug, design: offer.design!, lang: offer.lang, discount: offer.discount, days: offer.days, maxQty: offer.maxQty, deposit: offer.deposit })).code);
        link = `${SITE()}/${offer.lang}/o?c=${code}`;
      } catch {
        results.push({ phone, status: "failed", error: "Could not make the pre-order link" });
        continue;
      }
    }
    let body = text.replace(/\{name\}/gi, firstName(c.name) || "");
    if (link) body = /\{link\}/i.test(body) ? body.replace(/\{link\}/gi, link) : `${body} ${link}`;
    // WhatsApp template blanks must be one line: no line breaks, tabs or long runs of spaces.
    body = body.replace(/\s+/g, " ").trim();
    const r = await sendBroadcastWhatsApp({ phone, name: firstName(c.name), text: body, link });
    await recordSend({ phone, campaign, ok: r.ok, mock: r.mock, error: r.error, code }).catch(() => {});
    results.push({ phone, status: r.ok ? (r.mock ? "test" : "sent") : "failed", error: r.error });
  }
  return { ok: true, results };
}

const asDesign = (v: unknown) => (isOfferDesign(v) ? v : null);

/** Edits one saved person (name and/or number). */
export async function editContact(input: { phone: string; name: string; newPhone: string }): Promise<{ ok: boolean; error?: string }> {
  await requirePermission("promo_codes");
  const old = String(input.phone ?? "");
  if (normalizePhone(old) !== old) return { ok: false, error: "This person was not found." };
  const r = await updateContact(old, { name: String(input.name ?? ""), phone: String(input.newPhone ?? "") }).catch(() => ({ ok: false as const, error: "Could not save. Try again." }));
  if (r.ok) { await logAdminActivity("ManyChat: edited a contact").catch(() => {}); revalidatePath("/admin/manychat"); }
  return r.ok ? { ok: true } : { ok: false, error: r.error };
}

export async function manychatStatus(): Promise<{ mock: boolean }> {
  await requirePermission("promo_codes");
  return { mock: isBroadcastMock() };
}

/** Saves new (Arabic) names for people. Only the name changes. */
export async function renameContacts(items: { phone: string; name: string }[]): Promise<{ ok: boolean; count: number }> {
  await requirePermission("promo_codes");
  const clean = (Array.isArray(items) ? items : []).slice(0, 5000).map((i) => ({ phone: String(i?.phone ?? ""), name: String(i?.name ?? "").trim().slice(0, 60) })).filter((i) => normalizePhone(i.phone) === i.phone && i.name);
  const count = clean.length ? await setNames(clean).catch(() => 0) : 0;
  if (count) await logAdminActivity(`ManyChat: changed ${count} names to Arabic`).catch(() => {});
  revalidatePath("/admin/manychat");
  return { ok: count > 0, count };
}
