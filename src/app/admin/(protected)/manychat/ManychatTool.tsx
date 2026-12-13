"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle, Check, MagnifyingGlass, PencilSimple, Plus, PaperPlaneTilt, ShieldCheck, Trash, UploadSimple, UsersThree, WarningCircle, WhatsappLogo, X } from "@phosphor-icons/react";
import { glassButtonPrimary, glassButtonSecondary, glassCard, glassInput, glassTextarea } from "../../glass";
import type { Contact, ImportSummary } from "@/lib/manychat/store";
import { cleanId, readSheet, sheetRows, type ParsedSheet, type SheetRow } from "@/lib/manychat/shared";
import LookThumb from "@/components/preorder/LookThumb";
import { OFFER_DESIGNS, type OfferDesign } from "@/components/preorder/types";
import { IRAQ90_SLUG } from "@/components/preorder/iraq90-config";
import { editContact, importSheet, removeAll, removeContacts, sendBatch } from "./actions";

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

/** Ready-made messages. Click one to put it in the box, then change anything you like. */
const PO90_AR = "يا هلا {name}، نتمنى تكون بخير.\nحابين نبلغك إنه تم اختيارك من القائمة المختصرة للحجز المسبق للنسخة الجديدة من جاكيت التسعينات.\nسعر الحجز مخفّض: 65 ألف بدل سعر الإطلاق الرسمي 75 ألف، مع توصيل مجاني داخل العراق.\nانضم لفريقنا واحجز نسختك الخاصة من خلال الرابط.";
/** The one WhatsApp template Meta approved. Its words are fixed by Meta; only the name and the link button change per person. */
const APPROVED_TEXT = PO90_AR;

const newCampaignId = () => `c-${Date.now().toString(36)}`;

/** "Name, ID" lines typed or pasted by hand: the long run of digits is the ID, the rest is the name. */
function parseHandLines(text: string): SheetRow[] {
  const out: SheetRow[] = [];
  for (const line of text.split(/\r?\n/)) {
    const l = line.trim();
    if (!l) continue;
    const m = l.match(/(\d{6,20})/);
    out.push({ id: m ? m[1] : "", name: m ? l.replace(m[1], "").replace(/[,;\t|:-]+/g, " ").trim() : l });
  }
  return out;
}

export default function ManychatTool({ contacts, mock, products, depositDefault }: { contacts: Contact[]; mock: boolean; products: PickProduct[]; depositDefault: number }) {
  const router = useRouter();

  // ---------- add people: a file, or names and IDs pasted ----------
  const fileInput = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [fileName, setFileName] = useState("");
  const [sheet, setSheet] = useState<ParsedSheet | null>(null);
  const [nameCol, setNameCol] = useState(-1);
  const [idCol, setIdCol] = useState(-1);
  const [replace, setReplace] = useState(false);
  const [preview, setPreview] = useState<ImportSummary | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");

  const rows = useMemo(() => (sheet ? sheetRows(sheet, nameCol, idCol) : []), [sheet, nameCol, idCol]);

  const runPreview = async (r: SheetRow[], rep = replace) => {
    if (r.length === 0) { setPreview(null); return; }
    setBusy(true);
    const res = await importSheet({ rows: r, source: fileName, commit: false, replace: rep });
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
    setFileName(file.name); setSheet(s); setNameCol(s.nameCol); setIdCol(s.idCol);
    if (s.idCol < 0) { setNote({ ok: false, text: "I could not find the ManyChat IDs. Pick the ID column below." }); return; }
    await runPreview(sheetRows(s, s.nameCol, s.idCol));
  };

  const reset = () => { setSheet(null); setPreview(null); setFileName(""); setNote(null); if (fileInput.current) fileInput.current.value = ""; };

  const done = (s: ImportSummary) => `Added ${s.added} ${s.added === 1 ? "person" : "people"}${s.arabic ? ` (${s.arabic} names turned into Arabic)` : ""}.${s.removed && replace ? ` Removed ${s.removed} old ones first.` : ""} ${s.duplicatesOld + s.duplicatesFile} repeats skipped${s.invalid ? `, ${s.invalid} without a valid ID` : ""}.`;

  const confirm = async () => {
    setBusy(true);
    const res = await importSheet({ rows, source: fileName, commit: true, replace });
    setBusy(false);
    if (res.ok) { setNote({ ok: true, text: done(res.summary) }); setSheet(null); setPreview(null); setFileName(""); setReplace(false); router.refresh(); }
    else setNote({ ok: false, text: res.error });
  };

  const addPasted = async () => {
    const list = parseHandLines(pasteText);
    if (list.length === 0) { setNote({ ok: false, text: "Write at least one name and ID." }); return; }
    setBusy(true);
    const res = await importSheet({ rows: list, source: "Pasted", commit: true, replace });
    setBusy(false);
    if (!res.ok) { setNote({ ok: false, text: res.error }); return; }
    setNote({ ok: res.summary.added > 0, text: res.summary.added > 0 ? done(res.summary) : `Nothing added. ${res.summary.duplicatesOld + res.summary.duplicatesFile} repeats, ${res.summary.invalid} without a valid ID.` });
    if (res.summary.added > 0) { setPasteText(""); setReplace(false); router.refresh(); }
  };

  // ---------- edit one person ----------
  const [editing, setEditing] = useState<{ id: string; name: string; newId: string } | null>(null);
  const [editErr, setEditErr] = useState("");
  const saveEdit = async () => {
    if (!editing) return;
    const res = await editContact(editing);
    if (!res.ok) { setEditErr(res.error ?? "Could not save."); return; }
    setSel((s) => { const n = new Set(s); if (n.delete(editing.id)) { const ni = cleanId(editing.newId); if (ni) n.add(ni); } return n; });
    setEditing(null); setEditErr("");
    router.refresh();
  };

  // ---------- table ----------
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "new" | "sent">("all");
  const [page, setPage] = useState(0);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [confirmDel, setConfirmDel] = useState(false);
  const [confirmAll, setConfirmAll] = useState(false);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return contacts.filter((c) => {
      if (filter === "new" && c.sent > 0) return false;
      if (filter === "sent" && c.sent === 0) return false;
      return !t || c.name.toLowerCase().includes(t) || c.mcId.includes(t.replace(/\s/g, ""));
    });
  }, [contacts, q, filter]);
  const pages = Math.max(1, Math.ceil(shown.length / PAGE));
  const cur = Math.min(page, pages - 1);
  const slice = shown.slice(cur * PAGE, cur * PAGE + PAGE);
  const allShownSelected = shown.length > 0 && shown.every((c) => sel.has(c.mcId));
  const toggle = (p: string) => setSel((s) => { const n = new Set(s); if (n.has(p)) n.delete(p); else n.add(p); return n; });
  const toggleAll = () => setSel(allShownSelected ? new Set() : new Set(shown.map((c) => c.mcId)));
  const byId = useMemo(() => new Map(contacts.map((c) => [c.mcId, c])), [contacts]);
  const picked = [...sel].filter((p) => byId.has(p));
  const sendable = picked;

  const doRemove = async () => {
    if (!confirmDel) { setConfirmDel(true); return; }
    await removeContacts(picked); setSel(new Set()); setConfirmDel(false); router.refresh();
  };
  const doRemoveAll = async () => {
    if (!confirmAll) { setConfirmAll(true); return; }
    await removeAll(); setSel(new Set()); setConfirmAll(false); router.refresh();
  };

  // ---------- the private pre-order link each person gets ----------
  const withLink = true;
  const [slug, setSlug] = useState("");
  const [design, setDesign] = useState<OfferDesign>("classic");
  const [lang, setLang] = useState<"en" | "ar" | "ku">("ar");
  const [discount, setDiscount] = useState("10000");
  const [days, setDays] = useState("7");
  const [deposit, setDeposit] = useState(String(depositDefault));
  const [maxQty, setMaxQty] = useState("3");
  const product = products.find((p) => p.slug === slug) ?? null;
  const offer = withLink && product ? { slug: product.slug, design, lang, discount: Number(discount) || 0, days: Number(days) || 7, maxQty: Number(maxQty) || 3, deposit: Number(deposit) || 0 } : null;
  const linkReady = !withLink || !!product;
  const recommended: OfferDesign = slug === IRAQ90_SLUG ? "iraq90" : "classic";

  // ---------- send ----------
  const text = APPROVED_TEXT;
  const [sure, setSure] = useState(false);
  const [run, setRun] = useState<{ total: number; done: number; sent: number; test: number; failed: { id: string; error?: string }[]; skipped: number; skipReasons: string[]; finished: boolean } | null>(null);
  const campaign = useRef("");

  const start = async (only?: string[]) => {
    const targets = only ?? sendable;
    if (!text.trim() || targets.length === 0 || !linkReady) return;
    if (!only) campaign.current = newCampaignId();
    setRun({ total: targets.length, done: 0, sent: 0, test: 0, failed: [], skipped: 0, skipReasons: [], finished: false });
    for (let i = 0; i < targets.length; i += 10) {
      const part = targets.slice(i, i + 10);
      const res = await sendBatch({ ids: part, text, campaign: campaign.current, offer }).catch(() => null);
      setRun((r) => {
        if (!r) return r;
        const n = { ...r, done: r.done + part.length };
        if (!res || !res.ok) { n.failed = [...r.failed, ...part.map((id) => ({ id, error: res?.error ?? "Connection lost" }))]; return n; }
        for (const x of res.results) {
          if (x.status === "sent") n.sent++; else if (x.status === "test") n.test++; else if (x.status === "skipped") { n.skipped++; if (x.error && !n.skipReasons.includes(x.error)) n.skipReasons = [...n.skipReasons, x.error]; } else n.failed = [...n.failed, { id: x.id, error: x.error }];
        }
        return n;
      });
    }
    setRun((r) => (r ? { ...r, finished: true } : r));
    router.refresh();
  };
  const sample = byId.get(sendable[0] ?? picked[0] ?? "");
  const sampleLink = `capitres.com/${lang}/o?c=XXXXXXXXXXXX`;
  const sampleBase = text.replace(/\{name\}/gi, (sample?.name || "علي").split(/\s+/)[0]);
  const linkInText = /\{link\}/i.test(sampleBase);
  const sampleText = withLink && linkInText ? sampleBase.replace(/\{link\}/gi, sampleLink) : sampleBase;
  const showButton = withLink && !linkInText;

  const messaged = contacts.filter((c) => c.sent > 0).length;

  return (
    <div className="space-y-6">
      {mock && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-200">
          <WarningCircle size={20} className="mt-0.5 shrink-0" />
          <p><b>Test mode.</b> ManyChat is not connected yet, so nothing is really sent: pressing Send only saves a test record. It switches to real sending once <code>MANYCHAT_API_KEY</code> and <code>MANYCHAT_BROADCAST_FLOW_NS</code> are set in Vercel.</p>
        </div>
      )}

      <div className="grid grid-cols-3 gap-4">
        <Stat icon={UsersThree} label="People" value={contacts.length} note="saved ManyChat contacts" />
        <Stat icon={WhatsappLogo} label="Already messaged" value={messaged} note="got at least one message" />
        <Stat icon={CheckCircle} label="Not messaged yet" value={contacts.length - messaged} note="waiting" />
      </div>

      {/* Add people */}
      <section className={`${glassCard} p-6`}>
        <div className="flex items-start gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1B3445] text-xs font-bold text-white dark:bg-[#8FC7EF] dark:text-[#0B1620]">1</span>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Add people</h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">A CSV with a name column and a ManyChat ID column, or paste “name, ID” lines. English names that I know are turned into Arabic by themselves; nicknames stay as written. The same ID is never added twice.</p>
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
                <select value={nameCol} onChange={(e) => { const v = Number(e.target.value); setNameCol(v); void runPreview(sheetRows(sheet, v, idCol)); }} className={field}>
                  <option value={-1}>No name column</option>
                  {sheet.header.map((h, i) => <option key={i} value={i}>{h || `Column ${i + 1}`}</option>)}
                </select></label>
              <label className="block text-sm"><span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">ManyChat ID column</span>
                <select value={idCol} onChange={(e) => { const v = Number(e.target.value); setIdCol(v); void runPreview(sheetRows(sheet, nameCol, v)); }} className={field}>
                  <option value={-1}>Choose…</option>
                  {sheet.header.map((h, i) => <option key={i} value={i}>{h || `Column ${i + 1}`}</option>)}
                </select></label>
            </div>

            {preview && (
              <div className="rounded-2xl bg-slate-900/[0.04] p-4 dark:bg-white/[0.05]">
                <div className="flex flex-wrap items-center gap-2">
                  <Chip tone="green">{preview.added.toLocaleString("en-US")} new</Chip>
                  {preview.arabic > 0 && <Chip tone="slate">{preview.arabic.toLocaleString("en-US")} names to Arabic</Chip>}
                  <Chip tone="slate">{preview.duplicatesOld.toLocaleString("en-US")} already saved</Chip>
                  {preview.duplicatesFile > 0 && <Chip tone="slate">{preview.duplicatesFile.toLocaleString("en-US")} repeated in this file</Chip>}
                  {preview.invalid > 0 && <Chip tone="red">{preview.invalid.toLocaleString("en-US")} without a valid ID</Chip>}
                </div>
                {preview.invalidSamples.length > 0 && <p className="mt-2 text-xs text-slate-500">Not valid, for example: {preview.invalidSamples.join(" · ")}</p>}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button type="button" disabled={busy || !preview || preview.added + preview.updated === 0} onClick={() => void confirm()} className={`${glassButtonPrimary} flex h-11 cursor-pointer items-center gap-2 px-6 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50`}>
                <CheckCircle size={16} /> {busy ? "Working…" : preview ? (replace ? `Replace and add ${preview.added.toLocaleString("en-US")} people` : `Add ${preview.added.toLocaleString("en-US")} people`) : "Add people"}
              </button>
              {preview && preview.added + preview.updated === 0 && <span className="text-sm text-slate-500">Nothing new in this file.</span>}
            </div>
          </div>
        )}
        {note && <p className={`mt-4 flex items-center gap-2 text-sm ${note.ok ? "text-emerald-600 dark:text-emerald-300" : "text-red-600 dark:text-red-300"}`}>{note.ok ? <CheckCircle size={16} /> : <WarningCircle size={16} />}{note.text}</p>}

        <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-2xl border border-red-400/40 p-4 text-sm dark:border-red-300/30">
          <input type="checkbox" checked={replace} onChange={(e) => { setReplace(e.target.checked); void runPreview(rows, e.target.checked); }} className="mt-0.5 h-4 w-4 cursor-pointer" />
          <span><b className="text-slate-900 dark:text-slate-100">Start fresh: delete everyone saved before, then add these.</b><br /><span className="text-slate-500 dark:text-slate-400">Use this once to clear the old list. It also removes the old people saved with phone numbers.</span></span>
        </label>

        <div className="mt-6 border-t border-slate-300/50 pt-5 dark:border-white/10">
          <button type="button" onClick={() => setPasteOpen((o) => !o)} className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100"><Plus size={16} /> Paste names and IDs <span className="font-normal text-slate-500">(one person per line)</span></button>
          {pasteOpen && (
            <div className="mt-4 space-y-4">
              <textarea value={pasteText} onChange={(e) => setPasteText(e.target.value)} rows={6} placeholder={"Ali, 1188339886\nSara 1135138305696939"} className={glassTextarea} dir="auto" />
              <button type="button" disabled={busy} onClick={() => void addPasted()} className={`${glassButtonPrimary} flex h-11 cursor-pointer items-center gap-2 px-6 text-sm font-semibold disabled:opacity-50`}><Plus size={16} /> Add to the list</button>
            </div>
          )}
        </div>
      </section>

      {/* People */}
      <section className={`${glassCard} p-6`}>
        <div className="flex items-start gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1B3445] text-xs font-bold text-white dark:bg-[#8FC7EF] dark:text-[#0B1620]">2</span>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Choose who gets the message</h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">Press <b>Select everyone</b>, or tick people one by one.</p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[14rem] flex-1">
            <MagnifyingGlass size={16} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} placeholder="Search a name or ID" className={`${field} !ps-9`} />
          </div>
          <button type="button" onClick={() => setSel(new Set(shown.map((c) => c.mcId)))} className={`${glassButtonPrimary} h-9 cursor-pointer px-4 text-xs font-semibold`}>Select everyone{filter !== "all" || q ? " shown" : ""}</button>
          <div className="flex flex-wrap gap-2">
            {([["all", "All"], ["new", "Not messaged yet"], ["sent", "Messaged"]] as const).map(([k, l]) => (
              <button key={k} type="button" onClick={() => { setFilter(k); setPage(0); }} className={`h-9 cursor-pointer rounded-full px-4 text-xs font-semibold transition-colors ${filter === k ? "bg-[#1B3445] text-white dark:bg-[#8FC7EF] dark:text-[#0B1620]" : "bg-slate-900/[0.05] text-slate-600 hover:bg-slate-900/10 dark:bg-white/[0.06] dark:text-slate-300"}`}>{l}</button>
            ))}
          </div>
        </div>

        {contacts.length === 0 ? (
          <p className="mt-8 rounded-2xl bg-slate-900/[0.04] p-8 text-center text-sm text-slate-500 dark:bg-white/[0.05]">Nobody yet. Add your first people above.</p>
        ) : (
          <>
            <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-300/50 dark:border-white/10">
              <table className="w-full min-w-[34rem] text-sm">
                <thead className="bg-slate-900/[0.04] text-start text-xs tracking-wide text-slate-500 uppercase dark:bg-white/[0.05]">
                  <tr>
                    <th className="w-12 px-4 py-3 text-start"><input type="checkbox" aria-label="Select all" checked={allShownSelected} onChange={toggleAll} className="h-4 w-4 cursor-pointer" /></th>
                    <th className="px-2 py-3 text-start font-medium">Name</th>
                    <th className="px-2 py-3 text-start font-medium">ManyChat ID</th>
                    <th className="px-2 py-3 text-start font-medium">Status</th>
                    <th className="px-2 py-3 text-start font-medium">Last message</th>
                    <th className="w-24 px-2 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {slice.map((c) => (
                    editing?.id === c.mcId ? (
                      <tr key={c.mcId} className="border-t border-slate-300/40 bg-[#1B3445]/[0.07] dark:border-white/10 dark:bg-[#8FC7EF]/10">
                        <td className="px-4 py-2.5" />
                        <td className="px-2 py-2"><input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} maxLength={60} placeholder="Name" className={`${field} !h-9`} /></td>
                        <td className="px-2 py-2"><input value={editing.newId} onChange={(e) => setEditing({ ...editing, newId: e.target.value.replace(/\D/g, "") })} inputMode="numeric" dir="ltr" className={`${field} !h-9`} /></td>
                        <td colSpan={2} className="px-2 py-2 text-xs text-red-600 dark:text-red-300">{editErr}</td>
                        <td className="px-2 py-2"><span className="flex gap-1.5">
                          <button type="button" aria-label="Save" onClick={() => void saveEdit()} className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"><Check size={14} weight="bold" /></button>
                          <button type="button" aria-label="Cancel" onClick={() => { setEditing(null); setEditErr(""); }} className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-500/15"><X size={14} /></button>
                        </span></td>
                      </tr>
                    ) : (
                    <tr key={c.mcId} onClick={() => toggle(c.mcId)} className={`cursor-pointer border-t border-slate-300/40 transition-colors dark:border-white/10 ${sel.has(c.mcId) ? "bg-[#1B3445]/[0.07] dark:bg-[#8FC7EF]/10" : "hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.04]"}`}>
                      <td className="px-4 py-2.5"><input type="checkbox" aria-label={`Select ${c.name || c.mcId}`} checked={sel.has(c.mcId)} onChange={() => toggle(c.mcId)} onClick={(e) => e.stopPropagation()} className="h-4 w-4 cursor-pointer" /></td>
                      <td className="max-w-[14rem] truncate px-2 py-2.5 font-medium text-slate-900 dark:text-slate-100">{c.name || <span className="text-slate-400">No name</span>}</td>
                      <td className="px-2 py-2.5 tabular-nums text-slate-600 dark:text-slate-300" dir="ltr">{c.mcId}</td>
                      <td className="px-2 py-2.5">{c.sent > 0 ? <Chip tone="green">Messaged{c.sent > 1 ? ` ×${c.sent}` : ""}</Chip> : <Chip tone="slate">Ready</Chip>}</td>
                      <td className="px-2 py-2.5 text-slate-500">{when(c.lastSentAt)}</td>
                      <td className="px-2 py-2.5 text-end"><button type="button" aria-label={`Edit ${c.name || c.mcId}`} onClick={(e) => { e.stopPropagation(); setEditing({ id: c.mcId, name: c.name, newId: c.mcId }); setEditErr(""); }} className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-slate-500 hover:bg-slate-900/10 dark:hover:bg-white/10"><PencilSimple size={15} /></button></td>
                    </tr>
                    )
                  ))}
                  {slice.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Nobody matches.</td></tr>}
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

        <div className="mt-4 text-end">
          <button type="button" onClick={() => void doRemoveAll()} onBlur={() => setConfirmAll(false)} className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-4 text-xs font-semibold ${confirmAll ? "bg-red-500 text-white" : "bg-slate-900/[0.05] text-slate-600 hover:bg-slate-900/10 dark:bg-white/[0.06] dark:text-slate-300"}`}><Trash size={14} /> {confirmAll ? "Tap again: delete the whole list" : "Delete the whole list"}</button>
        </div>

        {picked.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl bg-[#1B3445] px-5 py-3 text-sm text-white dark:bg-[#8FC7EF]/20">
            <b>{picked.length.toLocaleString("en-US")} selected</b>
            <span className="ms-auto flex flex-wrap gap-2">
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
                      <button key={p.slug} type="button" aria-pressed={on} onClick={() => { setSlug(p.slug); setDesign(p.slug === IRAQ90_SLUG ? "iraq90" : "classic"); }} className={`relative cursor-pointer overflow-hidden rounded-2xl border text-start transition-all ${on ? "border-[#1B3445] ring-2 ring-[#1B3445] dark:border-[#8FC7EF] dark:ring-[#8FC7EF]" : "border-slate-300/60 hover:border-slate-400 dark:border-white/15"}`}>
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
              <label className="block text-sm"><span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Paid now (%) · 100 = everything</span><input value={deposit} onChange={(e) => setDeposit(e.target.value.replace(/\D/g, ""))} inputMode="numeric" className={field} /></label>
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
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Send the message</h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">Everyone gets this approved WhatsApp message with their own name and their own private link button.</p>
          </div>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <p className="mb-2 text-xs font-medium tracking-wide text-slate-500 uppercase">Message</p>
            <div className="rounded-2xl border border-[#1B3445] bg-[#1B3445]/10 p-4 ring-2 ring-[#1B3445] dark:border-[#8FC7EF] dark:bg-[#8FC7EF]/10 dark:ring-[#8FC7EF]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">90s Jacket pre-order</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300"><ShieldCheck size={14} weight="fill" /> Approved by Meta</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-slate-700 dark:text-slate-200" dir="rtl">{text.replace(/\{name\}/gi, "الاسم")}</p>
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs font-medium tracking-wide text-slate-500 uppercase">How it looks</p>
            <div className="rounded-2xl bg-[#e7e0d4] p-4 dark:bg-[#1a2630]">
              <div className="ms-auto max-w-[90%] rounded-2xl rounded-tr-sm bg-[#d9fdd3] px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap text-[#111] shadow-sm dark:bg-[#005c4b] dark:text-white" dir="rtl">{sampleText}</div>
              {showButton && <div className="ms-auto mt-1 max-w-[90%] rounded-2xl bg-white/80 px-4 py-2.5 text-center text-sm font-semibold text-[#0a7cff] dark:bg-white/10 dark:text-[#6cb6ff]" dir="ltr">🔗 {sampleLink}</div>}
            </div>
          </div>
        </div>

        <label className="mt-3 flex cursor-pointer items-start gap-3 text-sm">
          <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} className="mt-0.5 h-4 w-4 cursor-pointer" />
          <span className="text-slate-600 dark:text-slate-300">I checked the message and the people I selected{mock ? " (test mode: nothing will really be sent)" : ""}.</span>
        </label>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" disabled={!sure || !text.trim() || !linkReady || sendable.length === 0 || (!!run && !run.finished)} onClick={() => void start()} className={`${glassButtonPrimary} flex h-12 cursor-pointer items-center gap-2 px-7 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50`}>
            <PaperPlaneTilt size={18} weight="fill" /> {sendable.length ? `Send to ${sendable.length.toLocaleString("en-US")} ${sendable.length === 1 ? "person" : "people"}` : "Select people first"}
          </button>
          {sendable.length === 0 && picked.length === 0 && <span className="text-sm text-slate-500">Press “Select everyone” in step 2.</span>}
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
                <button type="button" onClick={() => void start(run.failed.map((f) => f.id))} className={`${glassButtonSecondary} mt-2 h-9 cursor-pointer px-4 text-xs font-semibold`}>Try the failed ones again</button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
