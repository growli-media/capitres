/** Helpers shared by the ManyChat page (browser) and its server actions: reading a sheet of names and ManyChat IDs, and turning English names into Arabic. */

export interface SheetRow { name: string; id: string }

/** Cleans a ManyChat contact ID to digits only (6 to 20 of them), or null. */
export const cleanId = (raw: string): string | null => { const d = String(raw ?? "").replace(/\D/g, ""); return d.length >= 6 && d.length <= 20 ? d : null; };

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

export interface ParsedSheet { header: string[]; body: string[][]; nameCol: number; idCol: number }

const ID_HINT = /(^|[^a-z])id($|[^a-z])|معرف|subscriber|contact|ئایدی/i;
const NAME_HINT = /name|customer|client|الاسم|اسم|ناو/i;

/** Finds which column holds the names and which the ManyChat IDs (by header, then by looking at the values). */
export function readSheet(text: string): ParsedSheet | null {
  const all = parseCsv(text);
  if (all.length === 0) return null;
  const width = Math.max(...all.map((r) => r.length));
  const looksLikeHeader = all[0].every((c) => cleanId(c) === null) && all.length > 1;
  const header = looksLikeHeader ? all[0].map((h) => h.trim()) : Array.from({ length: width }, (_, i) => `Column ${i + 1}`);
  const body = looksLikeHeader ? all.slice(1) : all;
  const share = (col: number) => body.slice(0, 200).filter((r) => cleanId(r[col] ?? "") && /^\s*\d+\s*$/.test(r[col] ?? "")).length / Math.max(1, Math.min(body.length, 200));
  let idCol = header.findIndex((h, i) => ID_HINT.test(h) && share(i) > 0);
  if (idCol < 0) { let best = -1, bestShare = 0.5; for (let c = 0; c < width; c++) { const s = share(c); if (s > bestShare) { best = c; bestShare = s; } } idCol = best; }
  let nameCol = header.findIndex((h, i) => i !== idCol && NAME_HINT.test(h));
  if (nameCol < 0) nameCol = Array.from({ length: width }, (_, i) => i).find((i) => i !== idCol && body.slice(0, 50).some((r) => /\p{L}/u.test(r[i] ?? ""))) ?? -1;
  return { header, body, nameCol, idCol };
}

export const sheetRows = (s: ParsedSheet, nameCol: number, idCol: number): SheetRow[] =>
  s.body.map((r) => ({ name: nameCol >= 0 ? (r[nameCol] ?? "").trim() : "", id: idCol >= 0 ? (r[idCol] ?? "").trim() : "" })).filter((r) => r.name || r.id);

export const firstName = (n: string) => n.trim().split(/\s+/)[0] ?? "";

/** Does this name contain English (Latin) letters? Those are the ones we offer to turn into Arabic. */
export const hasLatin = (n: string) => /[A-Za-z]/.test(n) && !/[؀-ۿ]/.test(n);

// Common Iraqi / Arabic names written in English letters (several spellings each).
const NAME_DICT: Record<string, string> = {
  noor: "نور", nour: "نور", marwan: "مروان", ahmed: "أحمد", ahmad: "أحمد", ali: "علي", fouad: "فؤاد", fuad: "فؤاد", osama: "أسامة", usama: "أسامة",
  mohammed: "محمد", mohammad: "محمد", muhammad: "محمد", mohamed: "محمد", mohamad: "محمد", maria: "ماريا", mariam: "مريم", maryam: "مريم",
  aqeel: "عقيل", aqil: "عقيل", marwah: "مروة", marwa: "مروة", yousif: "يوسف", yousef: "يوسف", youssef: "يوسف", yusuf: "يوسف", yusif: "يوسف",
  mohsin: "محسن", mohsen: "محسن", hussien: "حسين", hussein: "حسين", hussain: "حسين", hussin: "حسين", aws: "أوس", aus: "أوس", jylan: "جيلان", gylan: "جيلان",
  rawan: "روان", ruwan: "روان", lana: "لانا", teena: "تينا", tina: "تينا", mustafa: "مصطفى", mostafa: "مصطفى", fawaz: "فواز", harith: "حارث", haris: "حارث",
  dina: "دينا", jaafar: "جعفر", jafar: "جعفر", jaffar: "جعفر", mays: "ميس", maysa: "ميساء", tuqa: "تقى", toqa: "تقى", hashim: "هاشم", hashem: "هاشم",
  moaamar: "معمر", muamar: "معمر", ameer: "أمير", amir: "أمير", zahraa: "زهراء", zahra: "زهراء", bilal: "بلال", sami: "سامي", samy: "سامي",
  dikran: "ديكران", hussam: "حسام", husam: "حسام", jeremy: "جيريمي", haider: "حيدر", hayder: "حيدر", haidar: "حيدر", jumana: "جمانة", juman: "جمانة",
  laith: "ليث", layth: "ليث", batool: "بتول", batoul: "بتول", aram: "آرام", zaid: "زيد", zayd: "زيد", ellen: "إيلين", abdullah: "عبدالله", abdalla: "عبدالله",
  rosita: "روزيتا", baghdad: "بغداد", hasan: "حسن", hassan: "حسن", hassen: "حسن", ibrahim: "إبراهيم", ebrahim: "إبراهيم", omar: "عمر", umar: "عمر",
  sara: "سارة", sarah: "سارة", fatima: "فاطمة", fatma: "فاطمة", abbas: "عباس", karim: "كريم", kareem: "كريم", saif: "سيف", sayf: "سيف", sajjad: "سجاد", sajad: "سجاد",
  ammar: "عمار", yasser: "ياسر", yasir: "ياسر", hiba: "هبة", heba: "هبة", huda: "هدى", hoda: "هدى", raghad: "رغد", rand: "رند", reem: "ريم", rim: "ريم",
  rana: "رنا", salam: "سلام", sarmad: "سرمد", tariq: "طارق", tarek: "طارق", taha: "طه", thamer: "ثامر", zainab: "زينب", zeinab: "زينب", zaynab: "زينب",
  nabil: "نبيل", nadia: "نادية", firas: "فراس", faris: "فارس", fares: "فارس", khalid: "خالد", khaled: "خالد", hamza: "حمزة", hamid: "حامد", hadi: "هادي",
  jassim: "جاسم", jasim: "جاسم", jaber: "جابر", kamal: "كمال", kadhim: "كاظم", kazim: "كاظم", majid: "ماجد", mahdi: "مهدي", mahdy: "مهدي", manar: "منار",
  mohannad: "مهند", muhanad: "مهند", mazin: "مازن", muntadhar: "منتظر", muntather: "منتظر", murtadha: "مرتضى", murtada: "مرتضى", nada: "ندى",
  rami: "رامي", ramy: "رامي", rayan: "ريان", ryan: "ريان", riyadh: "رياض", riyad: "رياض", safa: "صفا", samir: "سمير", shams: "شمس", shahad: "شهد",
  yahya: "يحيى", yara: "يارا", younis: "يونس", yunus: "يونس", aya: "آية", ayah: "آية", amira: "أميرة", anwar: "أنور", alaa: "علاء", bassam: "بسام",
  basim: "باسم", bashir: "بشير", dalia: "داليا", dana: "دانا", diyar: "ديار", eman: "إيمان", iman: "إيمان", hawra: "حوراء", hawraa: "حوراء", layla: "ليلى",
  lina: "لينا", mona: "منى", noura: "نورة", ola: "علا", qasim: "قاسم", qassim: "قاسم", qusay: "قصي", shaima: "شيماء", tabarak: "تبارك", yassin: "ياسين",
  yaseen: "ياسين", ziad: "زياد", zeyad: "زياد", ziyad: "زياد", ayman: "أيمان", sally: "سالي", lara: "لارا", nour_: "نور", ahlam: "أحلام", wissam: "وسام",
  wisam: "وسام", al: "ال", abd: "عبد", abdul: "عبد", aiad: "إياد", iyad: "إياد", ayad: "إياد", assal: "أصال", ihsan: "إحسان", mahmoud: "محمود", mahmood: "محمود", hamed: "حامد", hameed: "حميد", saad: "سعد", saeed: "سعيد", said: "سعيد", sajda: "سجى",
};

/** English-letter name → Arabic first name, but only when the name is a known one. Nicknames, handles and unknown spellings stay exactly as written. */
export function arabicFirstName(name: string): string {
  const n = name.trim();
  if (!hasLatin(n)) return n;
  const first = n.split(/\s+/)[0] ?? "";
  return NAME_DICT[first.toLowerCase().replace(/[^a-z]/g, "")] ?? n;
}
