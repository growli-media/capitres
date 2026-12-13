"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle, Check, MagnifyingGlass, Globe, MapPin, PencilSimple, Plus, PaperPlaneTilt, ShieldCheck, Trash, UploadSimple, UsersThree, WarningCircle, WhatsappLogo, X } from "@phosphor-icons/react";
import { glassButtonPrimary, glassButtonSecondary, glassCard, glassInput, glassTextarea } from "../../glass";
import type { Contact, ImportSummary } from "@/lib/manychat/store";
import { LISTS, hasLatin, toArabicName, normalizePhone, readSheet, segmentLabel, sheetRows, type ListKey, type ParsedSheet, type SheetRow } from "@/lib/manychat/shared";
import LookThumb from "@/components/preorder/LookThumb";
import { OFFER_DESIGNS, type OfferDesign } from "@/components/preorder/types";
import { IRAQ90_SLUG } from "@/components/preorder/iraq90-config";
import { editContact, importSheet, markAgreed, removeContacts, removeList, renameContacts, sendBatch } from "./actions";

export interface PickProduct { slug: string; title: string; image: string | null; price: number; hidden: boolean }

const PAGE = 50;
const field = `h-11 w-full px-3 ${glassInput}`;
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "—");

function Stat({ icon: Icon, label, value, note }: { icon: typeof UsersThree; label: string; value: number; note: string }) {
  return (
    <div className={`${glassCard} !rounded-[28px] p-5`}>
      <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400"><Icon size={16} /><span className="text-xs font-medium tracking-wide uppercase">{label}</span></div>
      <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">{value.toLocaleString("en-US")}</p>
      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{note}</p>
    </div>
  );
}

function Chip({ tone, children }: { tone: "green" | "slate" | "amber" | "red"; children: React.ReactNode }) {
  const c = { green: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300", slate: "bg-slate-500/15 text-slate-600 dark:text-slate-300", amber: "bg-amber-500/15 text-amber-700 dark:text-amber-300", red: "bg-red-500/15 text-red-600 dark:text-red-300" }[tone];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${c}`}>{children}</span>;
}

type Lang3 = "en" | "ar" | "ku";
/** Ready-made messages. Click one to put it in the box, then change anything you like. */
const PO90_AR = "يا هلا {name}، نتمنى تكون بخير.\nحابين نبلغك إنه تم اختيارك من القائمة المختصرة للحجز المسبق للنسخة الجديدة من جاكيت التسعينات.\nسعر الحجز مخفّض: 65 ألف بدل سعر الإطلاق الرسمي 75 ألف، مع توصيل مجاني داخل العراق.\nانضم لفريقنا واحجز نسختك الخاصة من خلال الرابط.";
const TEMPLATES: { id: string; title: Record<Lang3, string>; text: Record<Lang3, string>; link: boolean }[] = [
  { id: "po90", link: true,
    title: { en: "90s Jacket pre-order (Meta template)", ar: "حجز جاكيت التسعينات (قالب Meta)", ku: "90s Jacket (Meta)" },
    text: { en: PO90_AR, ar: PO90_AR, ku: PO90_AR } },
  { id: "vip", link: true,
    title: { en: "VIP invite", ar: "دعوة VIP", ku: "بانگهێشتی VIP" },
    text: {
      en: "Hi {name}, you're one of the first to see our new drop. 🔥 We saved a private pre-order link just for you, with your own price. It stays open for 2 hours once you open it: {link}",
      ar: "هلا {name}، إنت من أوائل الناس اللي تشوف قطعتنا الجديدة 🔥 خصصنالك رابط طلب مسبق خاص بيك وبسعرك. ينفتح لمدة ساعتين من تدخل عليه: {link}",
      ku: "سڵاو {name}، تۆ یەکێکی لە یەکەمین کەسەکان کە پارچە نوێیەکەمان دەبینیت 🔥 لینکێکی تایبەتی پێشوەختەمان بۆ ئامادە کردوویت، بە نرخی تایبەت بەخۆت. دوای کردنەوەی دوو کاتژمێر کراوە دەمێنێتەوە: {link}",
    } },
  { id: "drop", link: true,
    title: { en: "New drop is out", ar: "الدروب نزل", ku: "کۆلێکشن هات" },
    text: {
      en: "{name}, the new Capitres drop is here. Pre-orders are open and your private link is ready: {link}",
      ar: "{name}، الدروب الجديد من Capitres نزل. الطلب المسبق مفتوح ورابطك الخاص جاهز: {link}",
      ku: "{name}، کۆلێکشنی نوێی Capitres هات. پێشوەختە داواکردن کراوەیە و لینکە تایبەتەکەت ئامادەیە: {link}",
    } },
  { id: "last", link: true,
    title: { en: "Last call", ar: "تذكير أخير", ku: "بیرخستنەوەی کۆتایی" },
    text: {
      en: "Hi {name}, a quick reminder: your private pre-order link is still open. Don't miss your size. {link}",
      ar: "هلا {name}، تذكير بسيط: رابط الطلب المسبق الخاص بيك للحين مفتوح. لا يفوتك قياسك. {link}",
      ku: "سڵاو {name}، بیرخستنەوەیەکی کورت: لینکی تایبەتی پێشوەختەت هێشتا کراوەیە. قەبارەکەت لەدەست مەدە. {link}",
    } },
  { id: "thanks", link: false,
    title: { en: "Thank you", ar: "شكراً", ku: "سوپاس" },
    text: {
      en: "Thank you for being part of Capitres, {name}. More football-inspired pieces are on the way.",
      ar: "شكراً {name} لأنك من عيلة Capitres. قطع جديدة مستوحاة من كرة القدم جاية بالطريق.",
      ku: "سوپاس {name} کە بەشێکیت لە Capitres. پارچەی نوێی بە ئیلهامی تۆپی پێ بەڕێوەن.",
    } },
];

const newCampaignId = () => `c-${Date.now().toString(36)}`;

/** "Name, number" lines (or "number name") typed or pasted by hand. */
function parseHandLines(text: string): SheetRow[] {
  const out: SheetRow[] = [];
  for (const line of text.split(/\r?\n/)) {
    const l = line.trim();
    if (!l) continue;
    const parts = l.split(/[,;\t]/).map((x) => x.trim()).filter(Boolean);
    let phone = "", name = "";
    if (parts.length >= 2) {
      const i = parts.findIndex((x) => normalizePhone(x));
      phone = i >= 0 ? parts[i] : parts[parts.length - 1];
      name = parts.filter((_, k) => k !== (i >= 0 ? i : parts.length - 1)).join(" ");
    } else {
      const m = l.match(/(\+?[\d\u0660-\u0669][\d\s\-()\u0660-\u0669]{6,})\s*$/) ?? l.match(/^(\+?[\d\u0660-\u0669][\d\s\-()\u0660-\u0669]{6,})/);
      phone = m ? m[1].trim() : l;
      name = m ? l.replace(m[1], "").trim() : "";
    }
    out.push({ name, phone });
  }
  return out;
}

export default function ManychatTool({ contacts: allContacts, mock, products }: { contacts: Contact[]; mock: boolean; products: PickProduct[] }) {
  const router = useRouter();

  // ---------- lists (Iraq / Abroad) ----------
  const [active, setActive] = useState<ListKey>("iraq");
  const contacts = useMemo(() => allContacts.filter((c) => c.list === active), [allContacts, active]);
  const listName = LISTS.find((l) => l.key === active)?.label ?? "";
  const [seg, setSeg] = useState("");
  const segments = useMemo(() => { const m = new Map<string, number>(); for (const c of contacts) if (c.segment) m.set(c.segment, (m.get(c.segment) ?? 0) + 1); return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])); }, [contacts]);
  const [replace, setReplace] = useState(false);
  const [confirmList, setConfirmList] = useState(false);
  const pickList = (k: ListKey) => { setActive(k); setSeg(""); setPage(0); setSel(new Set()); setConfirmDel(false); setConfirmList(false); setRun(null); };

  // ---------- upload ----------
  const fileInput = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [fileName, setFileName] = useState("");
  const [sheet, setSheet] = useState<ParsedSheet | null>(null);
  const [nameCol, setNameCol] = useState(-1);
  const [phoneCol, setPhoneCol] = useState(-1);
  const [agreed, setAgreed] = useState(false);
  const [preview, setPreview] = useState<ImportSummary | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  const rows = useMemo(() => (sheet ? sheetRows(sheet, nameCol, phoneCol) : []), [sheet, nameCol, phoneCol]);

  const runPreview = async (r: SheetRow[], optIn: boolean, rep = replace) => {
    if (r.length === 0) { setPreview(null); return; }
    setBusy(true);
    const res = await importSheet({ rows: r, optIn, source: fileName, commit: false, replace: rep });
    setBusy(false);
    setPreview(res.ok ? res.summary : null);
    if (!res.ok) setNote({ ok: false, text: res.error });
  };

  const load = async (file: File) => {
    setNote(null); setPreview(null);
    if (!/\.(csv|txt|tsv)$/i.test(file.name) && !file.type.includes("csv") && !file.type.includes("text")) {
      setNote({ ok: false, text: "Please upload a CSV file. In Excel: File → Save As → CSV (UTF-8)." });
      return;
    }
    const s = readSheet(await file.text());
    if (!s || s.body.length === 0) { setNote({ ok: false, text: "That file is empty." }); return; }
    setFileName(file.name); setSheet(s); setNameCol(s.nameCol); setPhoneCol(s.phoneCol);
    if (s.phoneCol < 0) { setNote({ ok: false, text: "I could not find the phone numbers. Pick the phone column below." }); return; }
    await runPreview(sheetRows(s, s.nameCol, s.phoneCol), agreed);
  };

  const reset = () => { setSheet(null); setPreview(null); setFileName(""); setNote(null); if (fileInput.current) fileInput.current.value = ""; };

  const confirm = async () => {
    setBusy(true);
    const res = await importSheet({ rows, optIn: agreed, source: fileName, commit: true, replace });
    setBusy(false);
    if (res.ok) {
      const s = res.summary;
      setNote({ ok: true, text: `Added ${s.added} new ${s.added === 1 ? "contact" : "contacts"} (Iraq ${s.perList.iraq}, Abroad ${s.perList.abroad}).${s.removed && replace ? ` Removed ${s.removed} old ones first.` : ""} ${s.duplicatesOld + s.duplicatesFile} duplicates skipped${s.updated ? `, ${s.updated} updated` : ""}.` });
      setReplace(false);
      setSheet(null); setPreview(null); setFileName("");
      router.refresh();
    } else setNote({ ok: false, text: res.error });
  };

  // ---------- add by hand ----------
  const [handOpen, setHandOpen] = useState(false);
  const [handMany, setHandMany] = useState(false);
  const [handName, setHandName] = useState("");
  const [handPhone, setHandPhone] = useState("");
  const [handText, setHandText] = useState("");
  const [handAgreed, setHandAgreed] = useState(false);
  const [handNote, setHandNote] = useState<{ ok: boolean; text: string } | null>(null);
  const addByHand = async () => {
    const list = handMany ? parseHandLines(handText) : [{ name: handName, phone: handPhone }];
    if (list.length === 0 || list.every((r) => !r.phone.trim())) { setHandNote({ ok: false, text: "Write at least one number." }); return; }
    setBusy(true);
    const res = await importSheet({ rows: list, optIn: handAgreed, source: "Added by hand", commit: true });
    setBusy(false);
    if (!res.ok) { setHandNote({ ok: false, text: res.error }); return; }
    const s = res.summary;
    const bad = s.invalid ? ` ${s.invalid} not a valid number.` : "";
    const dup = s.duplicatesOld + s.duplicatesFile ? ` ${s.duplicatesOld + s.duplicatesFile} already in the list.` : "";
    setHandNote({ ok: s.added + s.updated > 0, text: s.added + s.updated > 0 ? `Added ${s.added}.${dup}${bad}` : `Nothing added.${dup}${bad}` });
    if (s.added > 0) { setHandName(""); setHandPhone(""); setHandText(""); router.refresh(); }
  };

  // ---------- edit one person ----------
  const [editing, setEditing] = useState<{ phone: string; name: string; newPhone: string } | null>(null);
  const [editErr, setEditErr] = useState("");
  const saveEdit = async () => {
    if (!editing) return;
    const res = await editContact(editing);
    if (!res.ok) { setEditErr(res.error ?? "Could not save."); return; }
    setSel((s) => { const n = new Set(s); if (n.delete(editing.phone)) { const np = normalizePhone(editing.newPhone); if (np) n.add(np); } return n; });
    setEditing(null); setEditErr("");
    router.refresh();
  };

  // ---------- table ----------
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "can" | "new" | "no">("all");
  const [page, setPage] = useState(0);
  const [sel, setSel] = useState<Set<string>>(new Set());

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return contacts.filter((c) => {
      if (filter === "can" && !c.optIn) return false;
      if (filter === "new" && !(c.optIn && c.sent === 0)) return false;
      if (filter === "no" && c.optIn) return false;
      if (seg && c.segment !== seg) return false;
      return !t || c.name.toLowerCase().includes(t) || c.phone.includes(t.replace(/\s/g, ""));
    });
  }, [contacts, q, filter, seg]);
  const pages = Math.max(1, Math.ceil(shown.length / PAGE));
  const cur = Math.min(page, pages - 1);
  const slice = shown.slice(cur * PAGE, cur * PAGE + PAGE);
  const allShownSelected = shown.length > 0 && shown.every((c) => sel.has(c.phone));
  const toggle = (p: string) => setSel((s) => { const n = new Set(s); if (n.has(p)) n.delete(p); else n.add(p); return n; });
  const toggleAll = () => setSel(allShownSelected ? new Set() : new Set(shown.map((c) => c.phone)));
  const byPhone = useMemo(() => new Map(contacts.map((c) => [c.phone, c])), [contacts]);
  const picked = [...sel].filter((p) => byPhone.has(p));
  const sendable = picked.filter((p) => byPhone.get(p)?.optIn);

  const doRemove = async () => {
    if (!confirmDel) { setConfirmDel(true); return; }
    await removeContacts(picked); setSel(new Set()); setConfirmDel(false); router.refresh();
  };
  const [confirmDel, setConfirmDel] = useState(false);
  const [namesOpen, setNamesOpen] = useState(false);
  const [fix, setFix] = useState<{ phone: string; en: string; ar: string; sure: boolean; on: boolean }[]>([]);
  const [fixDone, setFixDone] = useState("");
  const latinCount = contacts.filter((c) => hasLatin(c.name)).length;
  const openNames = () => {
    setFix(contacts.filter((c) => hasLatin(c.name)).map((c) => { const t = toArabicName(c.name); return { phone: c.phone, en: c.name, ar: t.text, sure: t.sure, on: true }; }));
    setFixDone(""); setNamesOpen(true);
  };
  const saveNames = async () => {
    const items = fix.filter((f) => f.on && f.ar.trim()).map((f) => ({ phone: f.phone, name: f.ar.trim() }));
    const r = await renameContacts(items);
    setFixDone(r.ok ? `Saved ${r.count} Arabic names.` : "Nothing was saved."); setNamesOpen(false); router.refresh();
  };
  const doAgree = async () => { await markAgreed(picked); router.refresh(); };
  const selectReady = () => setSel(new Set(shown.filter((c) => c.optIn).map((c) => c.phone)));
  const doRemoveList = async () => {
    if (!confirmList) { setConfirmList(true); return; }
    await removeList(active); setSel(new Set()); setConfirmList(false); router.refresh();
  };

  // ---------- the private pre-order link each person gets ----------
  const [withLink, setWithLink] = useState(true);
  const [slug, setSlug] = useState("");
  const [design, setDesign] = useState<OfferDesign>("classic");
  const [lang, setLang] = useState<"en" | "ar" | "ku">("ar");
  const [discount, setDiscount] = useState("10000");
  const [days, setDays] = useState("7");
  const [deposit, setDeposit] = useState("30");
  const [maxQty, setMaxQty] = useState("3");
  const product = products.find((p) => p.slug === slug) ?? null;
  const offer = withLink && product ? { slug: product.slug, design, lang, discount: Number(discount) || 0, days: Number(days) || 7, maxQty: Number(maxQty) || 3, deposit: Number(deposit) || 0 } : null;
  const linkReady = !withLink || !!product;
  const recommended: OfferDesign = slug === IRAQ90_SLUG ? "iraq90swipe" : "classic";

  // ---------- send ----------
  const [text, setText] = useState(TEMPLATES[0].text.ar);
  const [metaOk, setMetaOk] = useState(false);
  const [sure, setSure] = useState(false);
  const [run, setRun] = useState<{ total: number; done: number; sent: number; test: number; failed: { phone: string; error?: string }[]; skipped: number; skipReasons: string[]; finished: boolean } | null>(null);
  const campaign = useRef("");
  const textArea = useRef<HTMLTextAreaElement>(null);

  const start = async (only?: string[]) => {
    const targets = only ?? sendable;
    if (!text.trim() || targets.length === 0 || !linkReady) return;
    if (!only) campaign.current = newCampaignId();
    setRun({ total: targets.length, done: 0, sent: 0, test: 0, failed: [], skipped: 0, skipReasons: [], finished: false });
    for (let i = 0; i < targets.length; i += 10) {
      const part = targets.slice(i, i + 10);
      const res = await sendBatch({ phones: part, text, campaign: campaign.current, offer }).catch(() => null);
      setRun((r) => {
        if (!r) return r;
        const n = { ...r, done: r.done + part.length };
        if (!res || !res.ok) { n.failed = [...r.failed, ...part.map((phone) => ({ phone, error: res?.error ?? "Connection lost" }))]; return n; }
        for (const x of res.results) {
          if (x.status === "sent") n.sent++; else if (x.status === "test") n.test++; else if (x.status === "skipped") { n.skipped++; if (x.error && !n.skipReasons.includes(x.error)) n.skipReasons = [...n.skipReasons, x.error]; } else n.failed = [...n.failed, { phone: x.phone, error: x.error }];
        }
        return n;
      });
    }
    setRun((r) => (r ? { ...r, finished: true } : r));
    router.refresh();
  };
  const sample = byPhone.get(sendable[0] ?? picked[0] ?? "");
  const tpText = (tp: (typeof TEMPLATES)[number]) => (withLink ? tp.text[lang] : tp.text[lang].replace(/\s*\{link\}/g, "").replace(/[:：]\s*$/, "."));
  const sampleLink = `capitres.com/${lang}/o?c=XXXXXXXXXXXX`;
  const sampleBase = text.replace(/\{name\}/gi, (sample?.name || "Ali").split(/\s+/)[0]);
  const linkInText = /\{link\}/i.test(sampleBase);
  const sampleText = withLink && linkInText ? sampleBase.replace(/\{link\}/gi, sampleLink) : sampleBase;
  const showButton = withLink && !linkInText;

  const agreedCount = contacts.filter((c) => c.optIn).length;
  const messaged = contacts.filter((c) => c.sent > 0).length;

  return (
    <div className="space-y-6">
      {mock && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-200">
          <WarningCircle size={20} className="mt-0.5 shrink-0" />
          <p><b>Test mode.</b> ManyChat is not connected yet, so nothing is really sent: pressing Send only saves a test record. It switches to real sending once <code>MANYCHAT_API_KEY</code> and <code>MANYCHAT_BROADCAST_FLOW_NS</code> are set in Vercel.</p>
        </div>
      )}

      {/* Lists */}
      <div className="grid gap-3 sm:grid-cols-2" role="tablist" aria-label="Lists">
        {LISTS.map((l) => {
          const mine = allContacts.filter((c) => c.list === l.key);
          const on = l.key === active;
          const Icon = l.key === "iraq" ? MapPin : Globe;
          return (
            <button key={l.key} type="button" role="tab" aria-selected={on} onClick={() => pickList(l.key)} className={`flex cursor-pointer items-center gap-4 rounded-[28px] border p-5 text-start transition-all ${on ? "border-[#1B3445] bg-[#1B3445] text-white shadow-lg dark:border-[#8FC7EF] dark:bg-[#8FC7EF]/20" : `border-slate-300/60 hover:border-slate-400 dark:border-white/15 ${glassCard}`}`}>
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${on ? "bg-white/15" : "bg-[#1B3445]/10 text-[#2A4A61] dark:bg-[#8FC7EF]/15 dark:text-[#8FC7EF]"}`}><Icon size={26} /></span>
              <span className="min-w-0">
                <span className="block text-lg font-bold tracking-tight">{l.label}</span>
                <span className={`block text-sm ${on ? "opacity-80" : "text-slate-500 dark:text-slate-400"}`}>{mine.length.toLocaleString("en-US")} {mine.length === 1 ? "person" : "people"} · {mine.filter((c) => c.optIn).length.toLocaleString("en-US")} can be messaged</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat icon={UsersThree} label={`${listName} contacts`} value={contacts.length} note="saved numbers" />
        <Stat icon={ShieldCheck} label="Can be messaged" value={agreedCount} note="agreed to receive messages" />
        <Stat icon={WhatsappLogo} label="Already messaged" value={messaged} note="got at least one message" />
        <Stat icon={CheckCircle} label="Not messaged yet" value={contacts.filter((c) => c.optIn && c.sent === 0).length} note="agreed, waiting" />
      </div>

      {/* Upload */}
      <section className={`${glassCard} p-6`}>
        <div className="flex items-start gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1B3445] text-xs font-bold text-white dark:bg-[#8FC7EF] dark:text-[#0B1620]">1</span>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Upload a customer sheet</h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">A CSV with a name column and a WhatsApp number column (from Wayl or anywhere). Upload as many times as you like: numbers you already saved are skipped automatically.</p>
          </div>
        </div>

        {!sheet ? (
          <div
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files?.[0]; if (f) void load(f); }}
            className={`mt-5 flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors ${drag ? "border-[#2A4A61] bg-[#1B3445]/10 dark:border-[#8FC7EF] dark:bg-[#8FC7EF]/10" : "border-slate-300/70 dark:border-white/15"}`}
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1B3445]/10 text-[#2A4A61] dark:bg-[#8FC7EF]/15 dark:text-[#8FC7EF]"><UploadSimple size={26} /></span>
            <p className="text-sm text-slate-600 dark:text-slate-300">Drop your CSV here, or</p>
            <button type="button" onClick={() => fileInput.current?.click()} className={`${glassButtonPrimary} flex h-11 cursor-pointer items-center gap-2 px-6 text-sm font-semibold`}><UploadSimple size={16} /> Choose a file</button>
            <input ref={fileInput} type="file" accept=".csv,.tsv,.txt,text/csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void load(f); }} />
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{fileName} <span className="font-normal text-slate-500">· {sheet.body.length.toLocaleString("en-US")} rows</span></p>
              <button type="button" onClick={reset} className="flex cursor-pointer items-center gap-1 text-sm text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"><X size={14} /> Choose another file</button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm"><span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Name column</span>
                <select value={nameCol} onChange={(e) => { const v = Number(e.target.value); setNameCol(v); void runPreview(sheetRows(sheet, v, phoneCol), agreed); }} className={field}>
                  <option value={-1}>No name column</option>
                  {sheet.header.map((h, i) => <option key={i} value={i}>{h || `Column ${i + 1}`}</option>)}
                </select></label>
              <label className="block text-sm"><span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">WhatsApp number column</span>
                <select value={phoneCol} onChange={(e) => { const v = Number(e.target.value); setPhoneCol(v); void runPreview(sheetRows(sheet, nameCol, v), agreed); }} className={field}>
                  <option value={-1}>Choose…</option>
                  {sheet.header.map((h, i) => <option key={i} value={i}>{h || `Column ${i + 1}`}</option>)}
                </select></label>
            </div>

            {preview && (
              <div className="rounded-2xl bg-slate-900/[0.04] p-4 dark:bg-white/[0.05]">
                <div className="flex flex-wrap items-center gap-2">
                  <Chip tone="green">{preview.added.toLocaleString("en-US")} new</Chip>
                  {preview.perList.iraq > 0 && <Chip tone="slate">Iraq: {preview.perList.iraq.toLocaleString("en-US")}</Chip>}
                  {preview.perList.abroad > 0 && <Chip tone="slate">Abroad: {preview.perList.abroad.toLocaleString("en-US")}</Chip>}
                  <Chip tone="slate">{preview.duplicatesOld.toLocaleString("en-US")} already saved</Chip>
                  {preview.duplicatesFile > 0 && <Chip tone="slate">{preview.duplicatesFile.toLocaleString("en-US")} repeated in this file</Chip>}
                  {preview.invalid > 0 && <Chip tone="red">{preview.invalid.toLocaleString("en-US")} not a valid number</Chip>}
                </div>
                {preview.invalidSamples.length > 0 && <p className="mt-2 text-xs text-slate-500">Not valid, for example: {preview.invalidSamples.join(" · ")}</p>}
                <p className="mt-2 text-xs text-slate-500">{replace && preview.removed > 0 ? `The ${preview.removed.toLocaleString("en-US")} people now saved in the same list(s) are removed first, then these ${preview.added.toLocaleString("en-US")} are added.` : `Duplicates are removed automatically. Only the ${preview.added.toLocaleString("en-US")} new numbers will be added.`} Numbers starting +964 go to Iraq, all others to Abroad.</p>
              </div>
            )}

            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-red-400/40 p-4 text-sm dark:border-red-300/30">
              <input type="checkbox" checked={replace} onChange={(e) => { setReplace(e.target.checked); void runPreview(rows, agreed, e.target.checked); }} className="mt-0.5 h-4 w-4 cursor-pointer" />
              <span><b className="text-slate-900 dark:text-slate-100">Start fresh: delete the people already saved first.</b><br /><span className="text-slate-500 dark:text-slate-400">Only the list(s) this file belongs to are emptied (Iraq numbers replace the Iraq list, other numbers replace the Abroad list). Leave this off to just add new people.</span></span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-300/60 p-4 text-sm dark:border-white/15">
              <input type="checkbox" checked={agreed} onChange={(e) => { setAgreed(e.target.checked); void runPreview(rows, e.target.checked); }} className="mt-0.5 h-4 w-4 cursor-pointer" />
              <span><b className="text-slate-900 dark:text-slate-100">These people agreed to receive WhatsApp messages from Capitres.</b><br /><span className="text-slate-500 dark:text-slate-400">WhatsApp only allows marketing messages to people who agreed. Without this tick the numbers are saved, but they cannot be messaged until you mark them as agreed.</span></span>
            </label>

            <div className="flex flex-wrap items-center gap-3">
              <button type="button" disabled={busy || !preview || preview.added + preview.updated === 0} onClick={() => void confirm()} className={`${glassButtonPrimary} flex h-11 cursor-pointer items-center gap-2 px-6 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50`}>
                <CheckCircle size={16} /> {busy ? "Working…" : preview ? (replace ? `Replace and add ${preview.added.toLocaleString("en-US")} contacts` : `Add ${preview.added.toLocaleString("en-US")} new contacts`) : "Add contacts"}
              </button>
              {preview && preview.added + preview.updated === 0 && <span className="text-sm text-slate-500">Nothing new in this file.</span>}
            </div>
          </div>
        )}
        {note && <p className={`mt-4 flex items-center gap-2 text-sm ${note.ok ? "text-emerald-600 dark:text-emerald-300" : "text-red-600 dark:text-red-300"}`}>{note.ok ? <CheckCircle size={16} /> : <WarningCircle size={16} />}{note.text}</p>}

        <div className="mt-6 border-t border-slate-300/50 pt-5 dark:border-white/10">
          <button type="button" onClick={() => setHandOpen((o) => !o)} className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100"><Plus size={16} /> Add people by hand <span className="font-normal text-slate-500">(not from Wayl)</span></button>
          {handOpen && (
            <div className="mt-4 space-y-4">
              <div className="flex gap-2">
                {([[false, "One person"], [true, "Several at once"]] as const).map(([m, l]) => (
                  <button key={l} type="button" onClick={() => setHandMany(m)} className={`h-9 cursor-pointer rounded-full px-4 text-xs font-semibold ${handMany === m ? "bg-[#1B3445] text-white dark:bg-[#8FC7EF] dark:text-[#0B1620]" : "bg-slate-900/[0.05] text-slate-600 dark:bg-white/[0.06] dark:text-slate-300"}`}>{l}</button>
                ))}
              </div>
              {handMany ? (
                <label className="block text-sm"><span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">One person per line: name, number</span>
                  <textarea value={handText} onChange={(e) => setHandText(e.target.value)} rows={5} placeholder={"Ali Hassan, 0770 123 4567\nSara, +964 750 111 2222"} className={glassTextarea} dir="auto" /></label>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm"><span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Name</span><input value={handName} onChange={(e) => setHandName(e.target.value)} maxLength={60} placeholder="Ali" className={field} /></label>
                  <label className="block text-sm"><span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">WhatsApp number</span><input value={handPhone} onChange={(e) => setHandPhone(e.target.value)} inputMode="tel" placeholder="0770 123 4567" className={field} dir="ltr" /></label>
                </div>
              )}
              <label className="flex cursor-pointer items-start gap-3 text-sm">
                <input type="checkbox" checked={handAgreed} onChange={(e) => setHandAgreed(e.target.checked)} className="mt-0.5 h-4 w-4 cursor-pointer" />
                <span className="text-slate-600 dark:text-slate-300">They agreed to receive WhatsApp messages from Capitres.</span>
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" disabled={busy} onClick={() => void addByHand()} className={`${glassButtonPrimary} flex h-11 cursor-pointer items-center gap-2 px-6 text-sm font-semibold disabled:opacity-50`}><Plus size={16} /> Add to the list</button>
                {handNote && <span className={`flex items-center gap-2 text-sm ${handNote.ok ? "text-emerald-600 dark:text-emerald-300" : "text-red-600 dark:text-red-300"}`}>{handNote.ok ? <CheckCircle size={16} /> : <WarningCircle size={16} />}{handNote.text}</span>}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Contacts */}
      <section className={`${glassCard} p-6`}>
        <div className="flex items-start gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1B3445] text-xs font-bold text-white dark:bg-[#8FC7EF] dark:text-[#0B1620]">2</span>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Choose who gets the message <span className="font-normal text-slate-500">· {listName} list</span></h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">Fastest way: press <b>Select everyone who can be messaged</b>. Or tick people one by one. Switch between Iraq and Abroad with the big buttons at the top.</p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[14rem] flex-1">
            <MagnifyingGlass size={16} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} placeholder="Search a name or number" className={`${field} !ps-9`} />
          </div>
          {segments.length > 1 && (
            <select value={seg} onChange={(e) => { setSeg(e.target.value); setPage(0); }} aria-label="Group" className={`${field} !h-9 !w-auto !rounded-full !px-4 text-xs font-semibold`}>
              <option value="">All groups</option>
              {segments.map(([k, n]) => <option key={k} value={k}>{segmentLabel(k)} ({n})</option>)}
            </select>
          )}
          <button type="button" onClick={selectReady} className={`${glassButtonPrimary} h-9 cursor-pointer px-4 text-xs font-semibold`}>Select everyone who can be messaged</button>
          <div className="flex flex-wrap gap-2">
            {([["all", "All"], ["can", "Can be messaged"], ["new", "Not messaged yet"], ["no", "Not agreed"]] as const).map(([k, l]) => (
              <button key={k} type="button" onClick={() => { setFilter(k); setPage(0); }} className={`h-9 cursor-pointer rounded-full px-4 text-xs font-semibold transition-colors ${filter === k ? "bg-[#1B3445] text-white dark:bg-[#8FC7EF] dark:text-[#0B1620]" : "bg-slate-900/[0.05] text-slate-600 hover:bg-slate-900/10 dark:bg-white/[0.06] dark:text-slate-300"}`}>{l}</button>
            ))}
          </div>
        </div>

        {contacts.length === 0 ? (
          <p className="mt-8 rounded-2xl bg-slate-900/[0.04] p-8 text-center text-sm text-slate-500 dark:bg-white/[0.05]">Nobody in the {listName} list yet. Upload a sheet above.</p>
        ) : (
          <>
            <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-300/50 dark:border-white/10">
              <table className="w-full min-w-[40rem] text-sm">
                <thead className="bg-slate-900/[0.04] text-start text-xs tracking-wide text-slate-500 uppercase dark:bg-white/[0.05]">
                  <tr>
                    <th className="w-12 px-4 py-3 text-start"><input type="checkbox" aria-label="Select all" checked={allShownSelected} onChange={toggleAll} className="h-4 w-4 cursor-pointer" /></th>
                    <th className="px-2 py-3 text-start font-medium">Name</th>
                    <th className="px-2 py-3 text-start font-medium">WhatsApp</th>
                    <th className="px-2 py-3 text-start font-medium">Group</th>
                    <th className="px-2 py-3 text-start font-medium">Status</th>
                    <th className="px-2 py-3 text-start font-medium">Last message</th>
                    <th className="w-24 px-2 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {slice.map((c) => (
                    editing?.phone === c.phone ? (
                      <tr key={c.phone} className="border-t border-slate-300/40 bg-[#1B3445]/[0.07] dark:border-white/10 dark:bg-[#8FC7EF]/10">
                        <td className="px-4 py-2.5" />
                        <td className="px-2 py-2"><input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} maxLength={60} placeholder="Name" className={`${field} !h-9`} /></td>
                        <td className="px-2 py-2"><input value={editing.newPhone} onChange={(e) => setEditing({ ...editing, newPhone: e.target.value })} inputMode="tel" dir="ltr" className={`${field} !h-9`} /></td>
                        <td colSpan={3} className="px-2 py-2 text-xs text-red-600 dark:text-red-300">{editErr}</td>
                        <td className="px-2 py-2"><span className="flex gap-1.5">
                          <button type="button" aria-label="Save" onClick={() => void saveEdit()} className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"><Check size={14} weight="bold" /></button>
                          <button type="button" aria-label="Cancel" onClick={() => { setEditing(null); setEditErr(""); }} className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-500/15"><X size={14} /></button>
                        </span></td>
                      </tr>
                    ) : (
                    <tr key={c.phone} onClick={() => toggle(c.phone)} className={`cursor-pointer border-t border-slate-300/40 transition-colors dark:border-white/10 ${sel.has(c.phone) ? "bg-[#1B3445]/[0.07] dark:bg-[#8FC7EF]/10" : "hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.04]"}`}>
                      <td className="px-4 py-2.5"><input type="checkbox" aria-label={`Select ${c.name || c.phone}`} checked={sel.has(c.phone)} onChange={() => toggle(c.phone)} onClick={(e) => e.stopPropagation()} className="h-4 w-4 cursor-pointer" /></td>
                      <td className="max-w-[14rem] truncate px-2 py-2.5 font-medium text-slate-900 dark:text-slate-100">{c.name || <span className="text-slate-400">No name</span>}</td>
                      <td className="px-2 py-2.5 tabular-nums text-slate-600 dark:text-slate-300" dir="ltr">{c.phone}</td>
                      <td className="px-2 py-2.5 text-xs text-slate-500">{c.segment ? segmentLabel(c.segment) : "—"}</td>
                      <td className="px-2 py-2.5">{!c.optIn ? <Chip tone="amber">Not agreed</Chip> : c.sent > 0 ? <Chip tone="green">Messaged{c.sent > 1 ? ` ×${c.sent}` : ""}</Chip> : <Chip tone="slate">Ready</Chip>}</td>
                      <td className="px-2 py-2.5 text-slate-500">{when(c.lastSentAt)}</td>
                    <td className="px-2 py-2.5 text-end"><button type="button" aria-label={`Edit ${c.name || c.phone}`} onClick={(e) => { e.stopPropagation(); setEditing({ phone: c.phone, name: c.name, newPhone: c.phone }); setEditErr(""); }} className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-slate-500 hover:bg-slate-900/10 dark:hover:bg-white/10"><PencilSimple size={15} /></button></td>
                    </tr>
                    )
                  ))}
                  {slice.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">Nobody matches.</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500">
              <span>{shown.length.toLocaleString("en-US")} {shown.length === 1 ? "person" : "people"}</span>
              {pages > 1 && (
                <span className="flex items-center gap-2">
                  <button type="button" disabled={cur === 0} onClick={() => setPage(cur - 1)} className={`${glassButtonSecondary} h-9 cursor-pointer px-4 text-xs disabled:opacity-40`}>Previous</button>
                  <span className="tabular-nums">{cur + 1} / {pages}</span>
                  <button type="button" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)} className={`${glassButtonSecondary} h-9 cursor-pointer px-4 text-xs disabled:opacity-40`}>Next</button>
                </span>
              )}
            </div>
          </>
        )}

        {latinCount > 0 && !namesOpen && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm">
            <span className="text-amber-900 dark:text-amber-200">{latinCount.toLocaleString("en-US")} {latinCount === 1 ? "name is" : "names are"} written in English letters.</span>
            <button type="button" onClick={openNames} className={`${glassButtonPrimary} ms-auto h-9 cursor-pointer px-4 text-xs font-semibold`}>Turn them into Arabic</button>
          </div>
        )}
        {fixDone && <p className="mt-3 flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-300"><CheckCircle size={16} />{fixDone}</p>}
        {namesOpen && (
          <div className="mt-4 rounded-2xl border border-slate-300/60 p-4 dark:border-white/15">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Check the Arabic names, fix any, then save</p>
            <p className="mt-0.5 text-xs text-slate-500">Nothing is sent. Names marked “check” were guessed, so look at them. Untick a row to keep that name as it is.</p>
            <div className="mt-3 max-h-96 overflow-y-auto rounded-xl border border-slate-300/50 dark:border-white/10">
              {fix.map((f, i) => (
                <div key={f.phone} className="flex items-center gap-3 border-b border-slate-300/40 px-3 py-2 last:border-0 dark:border-white/10">
                  <input type="checkbox" checked={f.on} onChange={(e) => setFix(fix.map((x, k) => (k === i ? { ...x, on: e.target.checked } : x)))} className="h-4 w-4 cursor-pointer" aria-label={`Change ${f.en}`} />
                  <span className="w-36 shrink-0 truncate text-sm text-slate-600 dark:text-slate-300" dir="ltr">{f.en}</span>
                  <input value={f.ar} onChange={(e) => setFix(fix.map((x, k) => (k === i ? { ...x, ar: e.target.value, sure: true } : x)))} dir="rtl" maxLength={60} className={`${field} !h-9 flex-1`} />
                  {f.sure ? <Chip tone="green">ok</Chip> : <Chip tone="amber">check</Chip>}
                </div>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => void saveNames()} className={`${glassButtonPrimary} h-10 cursor-pointer px-5 text-sm font-semibold`}>Save {fix.filter((f) => f.on).length} names</button>
              <button type="button" onClick={() => setNamesOpen(false)} className={`${glassButtonSecondary} h-10 cursor-pointer px-5 text-sm`}>Cancel</button>
            </div>
          </div>
        )}

        {contacts.length > 0 && (
          <div className="mt-4 text-end">
            <button type="button" onClick={() => void doRemoveList()} onBlur={() => setConfirmList(false)} className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-4 text-xs font-semibold ${confirmList ? "bg-red-500 text-white" : "bg-slate-900/[0.05] text-slate-600 hover:bg-slate-900/10 dark:bg-white/[0.06] dark:text-slate-300"}`}><Trash size={14} /> {confirmList ? `Tap again: delete all ${contacts.length.toLocaleString("en-US")} in ${listName}` : `Delete the whole ${listName} list`}</button>
          </div>
        )}

        {picked.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl bg-[#1B3445] px-5 py-3 text-sm text-white dark:bg-[#8FC7EF]/20">
            <b>{picked.length.toLocaleString("en-US")} selected</b>
            {sendable.length !== picked.length && <span className="opacity-75">· {picked.length - sendable.length} have not agreed and will be skipped</span>}
            <span className="ms-auto flex flex-wrap gap-2">
              {sendable.length !== picked.length && <button type="button" onClick={() => void doAgree()} className="h-9 cursor-pointer rounded-full bg-white/15 px-4 text-xs font-semibold hover:bg-white/25">They agreed</button>}
              <button type="button" onClick={() => void doRemove()} className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-4 text-xs font-semibold ${confirmDel ? "bg-red-500 text-white" : "bg-white/15 hover:bg-white/25"}`}><Trash size={14} /> {confirmDel ? "Tap again to remove" : "Remove"}</button>
              <button type="button" onClick={() => { setSel(new Set()); setConfirmDel(false); }} className="h-9 cursor-pointer rounded-full bg-white/15 px-4 text-xs font-semibold hover:bg-white/25">Clear</button>
            </span>
          </div>
        )}
      </section>

      {/* Link: product + look */}
      <section className={`${glassCard} p-6`}>
        <div className="flex items-start gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1B3445] text-xs font-bold text-white dark:bg-[#8FC7EF] dark:text-[#0B1620]">3</span>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Choose the product and the look</h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">Everyone you message gets their own private pre-order link (with their name on it) for the product and look you pick here. It works once and closes by itself.</p>
          </div>
          <label className="flex shrink-0 cursor-pointer items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={withLink} onChange={(e) => setWithLink(e.target.checked)} className="h-4 w-4 cursor-pointer" /> Add a link
          </label>
        </div>

        {withLink ? (
          <div className="mt-5 space-y-6">
            <div>
              <p className="mb-2 text-xs font-medium tracking-wide text-slate-500 uppercase">Product</p>
              {products.length === 0 ? <p className="text-sm text-slate-500">No products found.</p> : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                  {products.map((p) => {
                    const on = p.slug === slug;
                    return (
                      <button key={p.slug} type="button" aria-pressed={on} onClick={() => { setSlug(p.slug); setDesign(p.slug === IRAQ90_SLUG ? "iraq90swipe" : "classic"); }} className={`relative cursor-pointer overflow-hidden rounded-2xl border text-start transition-all ${on ? "border-[#1B3445] ring-2 ring-[#1B3445] dark:border-[#8FC7EF] dark:ring-[#8FC7EF]" : "border-slate-300/60 hover:border-slate-400 dark:border-white/15"}`}>
                        <div className="aspect-[3/4] bg-slate-200/60 dark:bg-white/5">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          {p.image && <img src={p.image} alt="" className="h-full w-full object-cover" />}
                        </div>
                        {p.hidden && <span className="absolute start-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-slate-700">Hidden</span>}
                        {on && <span className="absolute end-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#1B3445] text-white dark:bg-[#8FC7EF] dark:text-[#0B1620]"><CheckCircle size={14} weight="fill" /></span>}
                        <p className="truncate px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100">{p.title}</p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <p className="mb-2 text-xs font-medium tracking-wide text-slate-500 uppercase">Look</p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[...OFFER_DESIGNS].sort((a, b) => (a.id === recommended ? -1 : b.id === recommended ? 1 : 0)).map((o) => {
                  const on = o.id === design;
                  return (
                    <button key={o.id} type="button" aria-pressed={on} onClick={() => setDesign(o.id)} className={`cursor-pointer rounded-2xl border p-3 text-start transition-all ${on ? "border-[#1B3445] bg-[#1B3445]/10 ring-2 ring-[#1B3445] dark:border-[#8FC7EF] dark:bg-[#8FC7EF]/10 dark:ring-[#8FC7EF]" : "border-slate-300/60 hover:border-slate-400 dark:border-white/15"}`}>
                      <LookThumb design={o.id} image={product?.image ?? null} />
                      <span className="mt-2 flex items-center gap-2 px-1 text-sm font-semibold text-slate-900 dark:text-slate-100">{o.name}{o.id === recommended && <span className="rounded-full bg-[#1B3445] px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase dark:bg-[#8FC7EF] dark:text-[#0B1620]">Recommended</span>}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <label className="block text-sm"><span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Page language</span>
                <select value={lang} onChange={(e) => setLang(e.target.value as "en" | "ar" | "ku")} className={field}><option value="en">English</option><option value="ar">Arabic</option><option value="ku">Kurdish</option></select></label>
              <label className="block text-sm"><span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Discount (IQD)</span><input value={discount} onChange={(e) => setDiscount(e.target.value.replace(/\D/g, ""))} inputMode="numeric" className={field} /></label>
              <label className="block text-sm"><span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Valid for (days)</span><input value={days} onChange={(e) => setDays(e.target.value.replace(/\D/g, ""))} inputMode="numeric" className={field} /></label>
              <label className="block text-sm"><span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Deposit (%)</span><input value={deposit} onChange={(e) => setDeposit(e.target.value.replace(/\D/g, ""))} inputMode="numeric" className={field} /></label>
              <label className="block text-sm"><span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Max pieces each</span><input value={maxQty} onChange={(e) => setMaxQty(e.target.value.replace(/\D/g, ""))} inputMode="numeric" className={field} /></label>
            </div>
            {!product && <p className="flex items-center gap-2 text-sm text-amber-700 dark:text-amber-300"><WarningCircle size={16} /> Pick a product to continue.</p>}
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-500">No link: only your text is sent.</p>
        )}
      </section>

      {/* Send */}
      <section className={`${glassCard} p-6`}>
        <div className="flex items-start gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1B3445] text-xs font-bold text-white dark:bg-[#8FC7EF] dark:text-[#0B1620]">4</span>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Write the message and send</h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">Keep it short. Type <code>{"{name}"}</code> for each person&apos;s first name{withLink ? <> and <code>{"{link}"}</code> for their private link (added at the end if you leave it out)</> : null}. The text fills the blank in your approved WhatsApp template.</p>
          </div>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <p className="mb-2 text-xs font-medium tracking-wide text-slate-500 uppercase">Ready-made messages</p>
            <div className="mb-3 grid gap-2 sm:grid-cols-2">
              {TEMPLATES.map((tp) => {
                const body = tpText(tp);
                const on = text === body;
                return (
                  <button key={tp.id} type="button" aria-pressed={on} onClick={() => setText(body)} className={`cursor-pointer rounded-2xl border p-3 text-start transition-all ${on ? "border-[#1B3445] bg-[#1B3445]/10 ring-2 ring-[#1B3445] dark:border-[#8FC7EF] dark:bg-[#8FC7EF]/10 dark:ring-[#8FC7EF]" : "border-slate-300/60 hover:border-slate-400 dark:border-white/15"}`}>
                    <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">{tp.title[lang]}</span>
                    <span className="mt-1 line-clamp-2 block text-xs text-slate-500 dark:text-slate-400" dir={lang === "en" ? "ltr" : "rtl"}>{body}</span>
                  </button>
                );
              })}
            </div>
            <textarea ref={textArea} value={text} onChange={(e) => setText(e.target.value)} maxLength={600} rows={6} placeholder="Click a ready-made message above, or write your own…" className={glassTextarea} dir="auto" />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span className="flex gap-2">
                {(["{name}", ...(withLink ? ["{link}"] : [])]).map((tag) => (
                  <button key={tag} type="button" onClick={() => { const el = textArea.current; const at = el?.selectionStart ?? text.length; setText(text.slice(0, at) + tag + text.slice(at)); el?.focus(); }} className="h-8 cursor-pointer rounded-full bg-slate-900/[0.05] px-3 font-semibold hover:bg-slate-900/10 dark:bg-white/[0.06]">+ {tag}</button>
                ))}
              </span>
              <span className="tabular-nums">{text.length} / 600</span>
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs font-medium tracking-wide text-slate-500 uppercase">How it looks</p>
            <div className="rounded-2xl bg-[#e7e0d4] p-4 dark:bg-[#1a2630]">
              <div className="ms-auto max-w-[90%] rounded-2xl rounded-tr-sm bg-[#d9fdd3] px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap text-[#111] shadow-sm dark:bg-[#005c4b] dark:text-white">{sampleText || <span className="opacity-50">Your message appears here</span>}</div>
              {showButton && <div className="ms-auto mt-1 max-w-[90%] rounded-2xl bg-white/80 px-4 py-2.5 text-center text-sm font-semibold text-[#0a7cff] dark:bg-white/10 dark:text-[#6cb6ff]" dir="auto">🔗 {sampleLink}</div>}
            </div>
          </div>
        </div>

        <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-2xl border border-amber-500/40 p-4 text-sm">
          <input type="checkbox" checked={metaOk} onChange={(e) => setMetaOk(e.target.checked)} className="mt-0.5 h-4 w-4 cursor-pointer" />
          <span><b className="text-slate-900 dark:text-slate-100">Meta approved the WhatsApp template.</b><br /><span className="text-slate-500 dark:text-slate-400">Check in ManyChat that the template shows “Approved” and the flow is published. Until then WhatsApp refuses the messages, so Send stays locked.</span></span>
        </label>

        <label className="mt-3 flex cursor-pointer items-start gap-3 text-sm">
          <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} className="mt-0.5 h-4 w-4 cursor-pointer" />
          <span className="text-slate-600 dark:text-slate-300">I checked the message and the people I selected{mock ? " (test mode: nothing will really be sent)" : ""}.</span>
        </label>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" disabled={!metaOk || !sure || !text.trim() || !linkReady || sendable.length === 0 || (!!run && !run.finished)} onClick={() => void start()} className={`${glassButtonPrimary} flex h-12 cursor-pointer items-center gap-2 px-7 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50`}>
            <PaperPlaneTilt size={18} weight="fill" /> {sendable.length ? `Send to ${sendable.length.toLocaleString("en-US")} ${sendable.length === 1 ? "person" : "people"} in ${listName}` : "Select people first"}
          </button>
          {sendable.length === 0 && picked.length === 0 && <span className="text-sm text-slate-500">Press “Select everyone who can be messaged” in step 2.</span>}
        </div>

        {run && (
          <div className="mt-5 rounded-2xl bg-slate-900/[0.04] p-4 dark:bg-white/[0.05]">
            <div className="h-2 overflow-hidden rounded-full bg-slate-300/50 dark:bg-white/10"><div className="h-full rounded-full bg-[#1B3445] transition-all dark:bg-[#8FC7EF]" style={{ width: `${(run.done / run.total) * 100}%` }} /></div>
            <p className="mt-3 text-sm text-slate-700 dark:text-slate-200">
              {run.finished ? "Finished. " : `Sending… ${run.done} of ${run.total}. Keep this page open. `}
              {run.sent > 0 && <b>{run.sent} handed to ManyChat. </b>}
              {run.test > 0 && <b>{run.test} saved as test. </b>}
              {run.skipped > 0 && <span>{run.skipped} skipped{run.skipReasons.length ? ` (${run.skipReasons.join(", ")})` : ""}. </span>}
              {run.failed.length > 0 && <span className="text-red-600 dark:text-red-300">{run.failed.length} failed.</span>}
            </p>
            {run.finished && run.failed.length > 0 && (
              <div className="mt-3">
                <p className="text-xs text-slate-500">{run.failed.slice(0, 3).map((f) => f.error).filter(Boolean).join(" · ")}</p>
                <button type="button" onClick={() => void start(run.failed.map((f) => f.phone))} className={`${glassButtonSecondary} mt-2 h-9 cursor-pointer px-4 text-xs font-semibold`}>Try the failed ones again</button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
