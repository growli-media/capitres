import "server-only";
import { sql, jsonb } from "@/lib/db/client";
import { firstName, listOf, normalizePhone, type ListKey, type SheetRow } from "./shared";

/** WhatsApp contacts for ManyChat sending. Stored in the existing records table (kind "manychat-contact", one row per
 * phone number); every message attempt is a small "manychat-send" row. Nothing else in the database is touched. */
export interface Contact { id: number; phone: string; name: string; optIn: boolean; addedAt: string; source: string; sent: number; lastSentAt: string | null; list: ListKey; segment: string; size: string }

const MAX = 20000;

export async function listContacts(): Promise<Contact[]> {
  const rows = await sql<{ id: number; payload: { phone?: string; name?: string; optIn?: boolean; source?: string; segment?: string; size?: string }; created_at: Date }[]>`
    select id, payload, created_at from records where kind = 'manychat-contact' order by id desc limit ${MAX}`;
  const sends = await sql<{ phone: string; n: string; last: Date }[]>`
    select payload->>'phone' as phone, count(*) as n, max(created_at) as last from records
    where kind = 'manychat-send' and payload->>'ok' = 'true' and coalesce(payload->>'mock','false') = 'false' group by 1`;
  const by = new Map(sends.map((s) => [s.phone, s]));
  return rows.filter((r) => r.payload?.phone).map((r) => {
    const s = by.get(r.payload.phone as string);
    return { id: Number(r.id), phone: r.payload.phone as string, name: r.payload.name ?? "", optIn: !!r.payload.optIn, addedAt: new Date(r.created_at).toISOString(), source: r.payload.source ?? "", sent: s ? Number(s.n) : 0, lastSentAt: s ? new Date(s.last).toISOString() : null, list: listOf(r.payload.phone as string), segment: r.payload.segment ?? "", size: r.payload.size ?? "" };
  });
}

export interface ImportSummary {
  total: number; added: number; updated: number; duplicatesOld: number; duplicatesFile: number; invalid: number;
  invalidSamples: string[];
  /** New people per list, and how many saved people the "start fresh" option would remove first. */
  perList: Record<ListKey, number>; removed: number;
}

/** Reads a sheet's rows against what is already saved. With `commit` false nothing is written (the preview). */
export async function importRows(rows: SheetRow[], opts: { optIn: boolean; source: string; commit: boolean; replace?: boolean }): Promise<ImportSummary> {
  const existing = await sql<{ id: number; payload: { phone?: string; name?: string; optIn?: boolean; segment?: string } }[]>`
    select id, payload from records where kind = 'manychat-contact' limit ${MAX}`;
  // "Start fresh": the lists this file has people for are emptied first (the other list is never touched).
  const fileLists = new Set<ListKey>();
  for (const r of rows) { const p = normalizePhone(r.phone); if (p) fileLists.add(listOf(p)); }
  const doomed = opts.replace ? existing.filter((e) => e.payload?.phone && fileLists.has(listOf(e.payload.phone))) : [];
  const doomedIds = new Set(doomed.map((d) => d.id));
  const have = new Map(existing.filter((e) => e.payload?.phone && !doomedIds.has(e.id)).map((e) => [e.payload.phone as string, e]));
  const seen = new Set<string>();
  const sum: ImportSummary = { total: rows.length, added: 0, updated: 0, duplicatesOld: 0, duplicatesFile: 0, invalid: 0, invalidSamples: [], perList: { iraq: 0, abroad: 0 }, removed: doomed.length };
  const fresh: { phone: string; name: string; segment: string; size: string }[] = [];
  for (const r of rows) {
    const phone = normalizePhone(r.phone);
    if (!phone) { sum.invalid++; if (sum.invalidSamples.length < 5) sum.invalidSamples.push(r.phone || "(empty)"); continue; }
    if (seen.has(phone)) { sum.duplicatesFile++; continue; }
    seen.add(phone);
    const old = have.get(phone);
    if (old) {
      sum.duplicatesOld++;
      const fillName = !old.payload.name && !!r.name.trim();
      const giveConsent = opts.optIn && !old.payload.optIn;
      const fillSegment = !old.payload.segment && !!r.segment?.trim();
      if (fillName || giveConsent || fillSegment) {
        sum.updated++;
        if (opts.commit) await sql`update records set payload = payload || ${jsonb({ ...(fillName ? { name: r.name.trim().slice(0, 60) } : {}), ...(giveConsent ? { optIn: true } : {}), ...(fillSegment ? { segment: r.segment!.trim().slice(0, 40), size: (r.size ?? "").trim().slice(0, 40) } : {}) })}::jsonb where id = ${old.id} and kind = 'manychat-contact'`;
      }
      continue;
    }
    sum.added++; sum.perList[listOf(phone)]++;
    fresh.push({ phone, name: r.name.trim().slice(0, 60), segment: (r.segment ?? "").trim().slice(0, 40), size: (r.size ?? "").trim().slice(0, 40) });
  }
  if (opts.commit) {
    if (doomed.length) await sql`delete from records where kind = 'manychat-contact' and id = any(${doomed.map((d) => d.id)})`;
    for (let i = 0; i < fresh.length; i += 200) {
      const part = fresh.slice(i, i + 200);
      await sql`insert into records (kind, payload) select 'manychat-contact', x from jsonb_array_elements(${jsonb(part.map((c) => ({ phone: c.phone, name: c.name, optIn: opts.optIn, source: opts.source.slice(0, 80), list: listOf(c.phone), ...(c.segment ? { segment: c.segment } : {}), ...(c.size ? { size: c.size } : {}) })))}::jsonb) as x`;
    }
  }
  return sum;
}

export async function deleteContacts(phones: string[]): Promise<number> {
  const r = await sql`delete from records where kind = 'manychat-contact' and payload->>'phone' = any(${phones}) returning id`;
  return r.length;
}

/** Removes everyone in one list. */
export async function deleteList(list: ListKey): Promise<number> {
  const r = await sql`delete from records where kind = 'manychat-contact' and coalesce(payload->>'list', case when payload->>'phone' like '+964%' then 'iraq' else 'abroad' end) = ${list} returning id`;
  return r.length;
}

export async function setOptIn(phones: string[]): Promise<number> {
  const r = await sql`update records set payload = payload || '{"optIn": true}'::jsonb where kind = 'manychat-contact' and payload->>'phone' = any(${phones}) returning id`;
  return r.length;
}

export async function getContactsByPhone(phones: string[]): Promise<Map<string, { name: string; optIn: boolean }>> {
  const rows = await sql<{ payload: { phone: string; name?: string; optIn?: boolean } }[]>`
    select payload from records where kind = 'manychat-contact' and payload->>'phone' = any(${phones})`;
  return new Map(rows.map((r) => [r.payload.phone, { name: r.payload.name ?? "", optIn: !!r.payload.optIn }]));
}

export async function recordSend(entry: { phone: string; campaign: string; ok: boolean; mock: boolean; error?: string; code?: string }): Promise<void> {
  await sql`insert into records (kind, payload) values ('manychat-send', ${jsonb(entry)})`;
}

/** Has this person already had this exact campaign (so a retry never sends twice)? */
export async function alreadySent(campaign: string, phones: string[]): Promise<Set<string>> {
  const rows = await sql<{ phone: string }[]>`
    select payload->>'phone' as phone from records where kind = 'manychat-send' and payload->>'campaign' = ${campaign} and payload->>'ok' = 'true' and payload->>'phone' = any(${phones})`;
  return new Set(rows.map((r) => r.phone));
}

export { firstName };

/** Pre-order links already made for this campaign (so a retry reuses the person's link instead of making a second one). */
export async function campaignLinks(campaign: string, phones: string[]): Promise<Map<string, string>> {
  const rows = await sql<{ phone: string; code: string }[]>`
    select payload->>'phone' as phone, payload->>'code' as code from records
    where kind = 'manychat-send' and payload->>'campaign' = ${campaign} and payload->>'code' is not null and payload->>'phone' = any(${phones})`;
  return new Map(rows.map((r) => [r.phone, r.code]));
}

/** Changes a saved person's name and/or number. A number that already belongs to someone else is refused. */
export async function updateContact(oldPhone: string, next: { name: string; phone: string }): Promise<{ ok: true } | { ok: false; error: string }> {
  const phone = normalizePhone(next.phone);
  if (!phone) return { ok: false, error: "That is not a valid WhatsApp number." };
  const name = next.name.trim().slice(0, 60);
  if (phone !== oldPhone) {
    const taken = await sql`select id from records where kind = 'manychat-contact' and payload->>'phone' = ${phone} limit 1`;
    if (taken.length > 0) return { ok: false, error: "Another person already has this number." };
  }
  const r = await sql`update records set payload = payload || ${jsonb({ name, phone })}::jsonb where kind = 'manychat-contact' and payload->>'phone' = ${oldPhone} returning id`;
  return r.length ? { ok: true } : { ok: false, error: "This person was not found." };
}

/** Renames saved people (name only; the number stays). */
export async function setNames(items: { phone: string; name: string }[]): Promise<number> {
  let n = 0;
  for (const it of items) {
    const r = await sql`update records set payload = payload || ${jsonb({ name: it.name })}::jsonb where kind = 'manychat-contact' and payload->>'phone' = ${it.phone} returning id`;
    n += r.length;
  }
  return n;
}
