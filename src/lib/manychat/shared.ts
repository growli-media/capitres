/** Helpers shared by the ManyChat page (browser) and its server actions: reading a customer sheet and cleaning phone numbers. */

export interface SheetRow { name: string; phone: string }

/** Cleans a phone number to +CCCNNNNNNNN. Iraqi numbers may be written 0770…, 770…, 964770…, 00964770… or +964 770…;
 * other countries must come with their + or 00 prefix. Returns null when it cannot be a mobile number. */
export function normalizePhone(raw: string): string | null {
  let s = String(raw ?? "").trim();
  if (!s) return null;
  // Arabic-Indic and Persian digits
  s = s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0));
  const plus = s.startsWith("+");
  let d = s.replace(/\D/g, "");
  if (!d) return null;
  if (d.startsWith("00")) d = d.slice(2);
  else if (!plus && d.startsWith("0") && d.length === 11) d = "964" + d.slice(1); // 07701234567
  else if (!plus && d.startsWith("7") && d.length === 10) d = "964" + d; // 7701234567
  if (d.startsWith("9640")) d = "964" + d.slice(4); // +964 0770… typo
  if (d.startsWith("964")) return /^9647\d{9}$/.test(d) ? `+${d}` : null;
  return d.length >= 8 && d.length <= 15 ? `+${d}` : null;
}

/** Splits CSV text into rows. Handles quotes, a BOM and comma / semicolon / tab separators. */
export function parseCsv(text: string): string[][] {
  const t = text.replace(/^﻿/, "");
  const first = t.split(/\r?\n/, 1)[0] ?? "";
  const sep = [",", ";", "\t"].map((c) => [c, first.split(c).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const rows: string[][] = [];
  let row: string[] = [], cell = "", q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) {
      if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c;
    } else if (c === '"') q = true;
    else if (c === sep) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}

export interface ParsedSheet { header: string[]; body: string[][]; nameCol: number; phoneCol: number }

const PHONE_HINT = /phone|mobile|whats|number|tel|contact|هاتف|رقم|موبايل|جوال|تلفون|مۆبایل|ژمارە/i;
const NAME_HINT = /name|customer|client|الاسم|اسم|ناو/i;

/** Finds which column holds the names and which the phone numbers (by header, then by looking at the values). */
export function readSheet(text: string): ParsedSheet | null {
  const all = parseCsv(text);
  if (all.length === 0) return null;
  const width = Math.max(...all.map((r) => r.length));
  const looksLikeHeader = all[0].every((c) => normalizePhone(c) === null) && all.length > 1;
  const header = looksLikeHeader ? all[0].map((h) => h.trim()) : Array.from({ length: width }, (_, i) => `Column ${i + 1}`);
  const body = looksLikeHeader ? all.slice(1) : all;
  const share = (col: number) => body.slice(0, 200).filter((r) => normalizePhone(r[col] ?? "")).length / Math.max(1, Math.min(body.length, 200));
  let phoneCol = header.findIndex((h) => PHONE_HINT.test(h) && share(header.indexOf(h)) > 0);
  if (phoneCol < 0) {
    let best = -1, bestShare = 0.3;
    for (let c = 0; c < width; c++) { const s = share(c); if (s > bestShare) { best = c; bestShare = s; } }
    phoneCol = best;
  }
  let nameCol = header.findIndex((h, i) => i !== phoneCol && NAME_HINT.test(h));
  if (nameCol < 0) nameCol = Array.from({ length: width }, (_, i) => i).find((i) => i !== phoneCol && body.slice(0, 50).some((r) => /\p{L}/u.test(r[i] ?? "") && !/@/.test(r[i] ?? ""))) ?? -1;
  return { header, body, nameCol, phoneCol };
}

export const sheetRows = (s: ParsedSheet, nameCol: number, phoneCol: number): SheetRow[] =>
  s.body.map((r) => ({ name: nameCol >= 0 ? (r[nameCol] ?? "").trim() : "", phone: phoneCol >= 0 ? (r[phoneCol] ?? "").trim() : "" })).filter((r) => r.name || r.phone);

export const firstName = (n: string) => n.trim().split(/\s+/)[0] ?? "";
