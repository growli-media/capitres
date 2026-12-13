import "server-only";
import { sql, jsonb } from "@/lib/db/client";
import { arabicFirstName, cleanId, type SheetRow } from "./shared";

/** People to message through ManyChat, each known by their ManyChat ID (no phone numbers). Stored in the existing records
 * table (kind "manychat-contact", one row per ID); every message attempt is a small "manychat-send" row. Nothing else in the
 * database is touched. */
export interface Contact { id: number; mcId: string; name: string; addedAt: string; source: string; sent: number; lastSentAt: string | null }

const MAX = 20000;

export async function listContacts(): Promise<Contact[]> {
  const rows = await sql<{ id: number; payload: { mcId?: string; name?: string; source?: string }; created_at: Date }[]>`
    select id, payload, created_at from records where kind = 'manychat-contact' and payload->>'mcId' is not null order by id desc limit ${MAX}`;
  const sends = await sql<{ mc: string; n: string; last: Date }[]>`
    select payload->>'mcId' as mc, count(*) as n, max(created_at) as last from records
    where kind = 'manychat-send' and payload->>'ok' = 'true' and coalesce(payload->>'mock','false') = 'false' and payload->>'mcId' is not null group by 1`;
  const by = new Map(sends.map((s) => [s.mc, s]));
  return rows.map((r) => {
    const s = by.get(r.payload.mcId as string);
    return { id: Number(r.id), mcId: r.payload.mcId as string, name: r.payload.name ?? "", addedAt: new Date(r.created_at).toISOString(), source: r.payload.source ?? "", sent: s ? Number(s.n) : 0, lastSentAt: s ? new Date(s.last).toISOString() : null };
  });
}

export interface ImportSummary { total: number; added: number; updated: number; duplicatesOld: number; duplicatesFile: number; invalid: number; invalidSamples: string[]; removed: number; arabic: number }

/** Reads a sheet's rows against what is already saved. With `commit` false nothing is written (the preview). English names that are
 * known are turned into Arabic; nicknames stay as written. With `replace`, everything saved before (old phone-number rows too) goes first. */
export async function importRows(rows: SheetRow[], opts: { source: string; commit: boolean; replace?: boolean }): Promise<ImportSummary> {
  const existing = await sql<{ id: number; payload: { mcId?: string; name?: string } }[]>`select id, payload from records where kind = 'manychat-contact' limit ${MAX}`;
  const doomed = opts.replace ? existing : [];
  const have = new Map(opts.replace ? [] : existing.filter((e) => e.payload?.mcId).map((e) => [e.payload.mcId as string, e]));
  const seen = new Set<string>();
  const sum: ImportSummary = { total: rows.length, added: 0, updated: 0, duplicatesOld: 0, duplicatesFile: 0, invalid: 0, invalidSamples: [], removed: doomed.length, arabic: 0 };
  const fresh: { mcId: string; name: string }[] = [];
  for (const r of rows) {
    const mcId = cleanId(r.id);
    if (!mcId) { sum.invalid++; if (sum.invalidSamples.length < 5) sum.invalidSamples.push(r.id || "(empty)"); continue; }
    if (seen.has(mcId)) { sum.duplicatesFile++; continue; }
    seen.add(mcId);
    const nm = arabicFirstName(r.name).slice(0, 60);
    if (nm !== r.name.trim()) sum.arabic++;
    const old = have.get(mcId);
    if (old) {
      sum.duplicatesOld++;
      if (!old.payload.name && nm) { sum.updated++; if (opts.commit) await sql`update records set payload = payload || ${jsonb({ name: nm })}::jsonb where id = ${old.id} and kind = 'manychat-contact'`; }
      continue;
    }
    sum.added++;
    fresh.push({ mcId, name: nm });
  }
  if (opts.commit) {
    if (doomed.length) await sql`delete from records where kind = 'manychat-contact' and id = any(${doomed.map((d) => d.id)})`;
    for (let i = 0; i < fresh.length; i += 200) {
      const part = fresh.slice(i, i + 200);
      await sql`insert into records (kind, payload) select 'manychat-contact', x from jsonb_array_elements(${jsonb(part.map((c) => ({ mcId: c.mcId, name: c.name, source: opts.source.slice(0, 80) })))}::jsonb) as x`;
    }
  }
  return sum;
}

export async function deleteContacts(ids: string[]): Promise<number> {
  const r = await sql`delete from records where kind = 'manychat-contact' and payload->>'mcId' = any(${ids}) returning id`;
  return r.length;
}

/** Removes everyone, including rows saved the old way (with phone numbers). */
export async function deleteAllContacts(): Promise<number> {
  const r = await sql`delete from records where kind = 'manychat-contact' returning id`;
  return r.length;
}

export async function getContactsById(ids: string[]): Promise<Map<string, { name: string }>> {
  const rows = await sql<{ payload: { mcId: string; name?: string } }[]>`select payload from records where kind = 'manychat-contact' and payload->>'mcId' = any(${ids})`;
  return new Map(rows.map((r) => [r.payload.mcId, { name: r.payload.name ?? "" }]));
}

export async function recordSend(entry: { mcId: string; campaign: string; ok: boolean; mock: boolean; error?: string; code?: string }): Promise<void> {
  await sql`insert into records (kind, payload) values ('manychat-send', ${jsonb(entry)})`;
}

/** Has this person already had this exact campaign (so a retry never sends twice)? */
export async function alreadySent(campaign: string, ids: string[]): Promise<Set<string>> {
  const rows = await sql<{ mc: string }[]>`
    select payload->>'mcId' as mc from records where kind = 'manychat-send' and payload->>'campaign' = ${campaign} and payload->>'ok' = 'true' and payload->>'mcId' = any(${ids})`;
  return new Set(rows.map((r) => r.mc));
}

/** Pre-order links already made for this campaign (so a retry reuses the person's link instead of making a second one). */
export async function campaignLinks(campaign: string, ids: string[]): Promise<Map<string, string>> {
  const rows = await sql<{ mc: string; code: string }[]>`
    select payload->>'mcId' as mc, payload->>'code' as code from records
    where kind = 'manychat-send' and payload->>'campaign' = ${campaign} and payload->>'code' is not null and payload->>'mcId' = any(${ids})`;
  return new Map(rows.map((r) => [r.mc, r.code]));
}

/** Changes a saved person's name and/or ManyChat ID. An ID that already belongs to someone else is refused. */
export async function updateContact(oldId: string, next: { name: string; mcId: string }): Promise<{ ok: true } | { ok: false; error: string }> {
  const mcId = cleanId(next.mcId);
  if (!mcId) return { ok: false, error: "That is not a valid ManyChat ID." };
  const name = next.name.trim().slice(0, 60);
  if (mcId !== oldId) {
    const taken = await sql`select id from records where kind = 'manychat-contact' and payload->>'mcId' = ${mcId} limit 1`;
    if (taken.length > 0) return { ok: false, error: "Another person already has this ID." };
  }
  const r = await sql`update records set payload = payload || ${jsonb({ name, mcId })}::jsonb where kind = 'manychat-contact' and payload->>'mcId' = ${oldId} returning id`;
  return r.length ? { ok: true } : { ok: false, error: "This person was not found." };
}
