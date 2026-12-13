/** Helpers shared by the ManyChat page (browser) and its server actions: reading a customer sheet and cleaning phone numbers. */

export interface SheetRow { name: string; phone: string; segment?: string; size?: string }

/** The lists people are sorted into. Iraqi numbers (+964) go to "Iraq", every other number to "Abroad". */
export type ListKey = "iraq" | "abroad";
export const LISTS: { key: ListKey; label: string; hint: string }[] = [
  { key: "iraq", label: "Iraq", hint: "numbers starting +964" },
  { key: "abroad", label: "Abroad", hint: "everyone outside Iraq" },
];
export const listOf = (phone: string): ListKey => (phone.startsWith("+964") ? "iraq" : "abroad");

const SEGMENT_NAMES: Record<string, string> = { interested: "Interested", repeat: "Repeat buyers", royal: "Royal", "last 6 months": "Bought in last 6 months", rest: "Everyone else", diaspora: "Diaspora" };
/** "3-last-6-months" → "Bought in last 6 months". */
export const segmentLabel = (s: string) => { const k = s.trim().toLowerCase().replace(/^\d+\s*[-_.]\s*/, "").replace(/[-_]+/g, " "); return SEGMENT_NAMES[k] ?? (k ? k.charAt(0).toUpperCase() + k.slice(1) : ""); };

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

export interface ParsedSheet { header: string[]; body: string[][]; nameCol: number; phoneCol: number; segmentCol: number; sizeCol: number }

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
  const segmentCol = header.findIndex((h) => /^(segment|group|category)$/i.test(h.trim()));
  const sizeCol = header.findIndex((h) => /^(last[_ ]?size|size)$/i.test(h.trim()));
  return { header, body, nameCol, phoneCol, segmentCol, sizeCol };
}

export const sheetRows = (s: ParsedSheet, nameCol: number, phoneCol: number): SheetRow[] =>
  s.body.map((r) => ({
    name: nameCol >= 0 ? (r[nameCol] ?? "").trim() : "", phone: phoneCol >= 0 ? (r[phoneCol] ?? "").trim() : "",
    segment: s.segmentCol >= 0 ? (r[s.segmentCol] ?? "").trim() : "", size: s.sizeCol >= 0 ? (r[s.sizeCol] ?? "").trim() : "",
  })).filter((r) => r.name || r.phone);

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

const DIGRAPHS: [string, string][] = [["sh", "ش"], ["kh", "خ"], ["gh", "غ"], ["th", "ث"], ["ch", "تش"], ["ph", "ف"], ["aa", "ا"], ["ee", "ي"], ["ii", "ي"], ["oo", "و"], ["ou", "و"], ["uu", "و"]];
const LETTERS: Record<string, string> = { b: "ب", c: "ك", d: "د", f: "ف", g: "ج", h: "ه", j: "ج", k: "ك", l: "ل", m: "م", n: "ن", p: "ب", q: "ق", r: "ر", s: "س", t: "ت", v: "ف", w: "و", x: "كس", y: "ي", z: "ز" };

function guessWord(w: string): string {
  const s = w.toLowerCase().replace(/[^a-z]/g, "");
  let out = "";
  for (let i = 0; i < s.length; ) {
    const two = s.slice(i, i + 2);
    const di = DIGRAPHS.find(([k]) => k === two);
    if (di) { out += di[1]; i += 2; continue; }
    const c = s[i];
    if ("aeiou".includes(c)) {
      if (i === 0) out += c === "a" ? "أ" : c === "i" || c === "e" ? "إ" : "أ";
      else if (i === s.length - 1) out += c === "a" ? "ا" : c === "i" ? "ي" : c === "u" ? "و" : "";
      // vowels in the middle are not written in Arabic
    } else out += LETTERS[c] ?? "";
    i++;
  }
  return out;
}

/** English-letter name → Arabic. `sure` is true only when every word was found in the name list; a guess must be checked by a person. */
export function toArabicName(name: string): { text: string; sure: boolean } {
  let sure = true;
  const text = name.trim().split(/\s+/).map((w) => {
    const hit = NAME_DICT[w.toLowerCase().replace(/[^a-z]/g, "")];
    if (hit) return hit;
    if (/[A-Za-z]/.test(w)) { sure = false; return guessWord(w) || w; }
    return w;
  }).join(" ");
  return { text, sure };
}
