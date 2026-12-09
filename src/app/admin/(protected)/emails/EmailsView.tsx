"use client";

import { useMemo, useState } from "react";
import { DownloadSimple, Envelope } from "@phosphor-icons/react";
import { downloadCsv } from "../components/csv";
import { glassCard, glassInput, glassButtonSecondary, glassTone } from "../../glass";

export interface EmailRow {
  email: string;
  date: string;
  sources: ("popup" | "form")[];
  code: string;
  phone: string;
  product: string;
  locale: string;
}

type Filter = "all" | "popup" | "form";

const fmt = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
/** Stops a spreadsheet from treating text that starts with = + - @ as a formula. */
const safe = (v: string) => (/^[=+\-@]/.test(v) ? `'${v}` : v);
const srcLabel = (s: string) => (s === "popup" ? "Popup" : "Footer form");

export default function EmailsView({ rows }: { rows: EmailRow[] }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  // eslint-disable-next-line react-hooks/purity
  const weekAgo = useMemo(() => Date.now() - 7 * 86_400_000, []);
  const shown = useMemo(
    () => rows.filter((r) => (filter === "all" || r.sources.includes(filter)) && (!q || r.email.includes(q.trim().toLowerCase()) || r.phone.includes(q.trim()))),
    [rows, q, filter],
  );
  const stats = [
    { label: "Total emails", value: rows.length },
    { label: "From the popup", value: rows.filter((r) => r.sources.includes("popup")).length },
    { label: "From the footer form", value: rows.filter((r) => r.sources.includes("form")).length },
    { label: "Last 7 days", value: rows.filter((r) => new Date(r.date).getTime() >= weekAgo).length },
  ];

  const exportCsv = () =>
    downloadCsv(
      `capitres-emails-${new Date().toISOString().slice(0, 10)}.csv`,
      shown.map((r) => ({ email: safe(r.email), signed_up: r.date.slice(0, 10), source: r.sources.map(srcLabel).join(" + "), discount_code: r.code, whatsapp: safe(r.phone), product: r.product, language: r.locale })),
    );

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Emails</h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Everyone who left an email or a WhatsApp number. One row per person. This is your list for email marketing and the members program later.</p>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className={`${glassCard} p-4`}>
            <p className="text-xs text-slate-500 dark:text-slate-400">{s.label}</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">{s.value.toLocaleString("en-US")}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search email or WhatsApp" aria-label="Search email or WhatsApp" className={`h-10 min-w-0 flex-1 basis-48 px-3 ${glassInput}`} />
        <div className="flex gap-1.5">
          {([["all", "All"], ["popup", "Popup"], ["form", "Footer form"]] as const).map(([id, label]) => (
            <button key={id} type="button" onClick={() => setFilter(id)} className={`h-10 cursor-pointer rounded-full px-4 text-sm font-medium ${filter === id ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "bg-slate-200/70 text-slate-700 dark:bg-slate-700/60 dark:text-slate-200"}`}>{label}</button>
          ))}
        </div>
        <button type="button" onClick={exportCsv} disabled={shown.length === 0} className={`flex h-10 shrink-0 cursor-pointer items-center gap-2 px-4 text-sm font-semibold text-slate-700 disabled:opacity-50 dark:text-slate-300 ${glassButtonSecondary}`}>
          <DownloadSimple size={16} aria-hidden="true" />Download CSV
        </button>
      </div>

      {shown.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-slate-300 py-16 text-center dark:border-slate-700">
          <Envelope size={28} className="mx-auto mb-3 text-slate-300 dark:text-slate-600" />
          <p className="text-sm text-slate-500 dark:text-slate-400">{rows.length === 0 ? "No emails yet. They appear here once people sign up." : "No match."}</p>
        </div>
      ) : (
        <>
          <div className="mt-4 space-y-2 md:hidden">
            {shown.slice(0, 500).map((r) => (
              <div key={r.email || r.phone} className={`${glassCard} p-3`}>
                <p className="truncate font-medium text-slate-900 dark:text-slate-100">{r.email || "WhatsApp only"}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>{fmt(r.date)}</span>
                  {r.sources.map((s) => <span key={s} className={`rounded-full px-2 py-0.5 ${s === "popup" ? glassTone.info : glassTone.neutral}`}>{srcLabel(s)}</span>)}
                  {r.code && <span className="font-mono">{r.code}</span>}
                </div>
              </div>
            ))}
          </div>
          <div className={`${glassCard} mt-4 hidden overflow-x-auto md:block`}>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-start text-xs text-slate-500 dark:text-slate-400">
                  {["Email", "Signed up", "From", "Discount code", "WhatsApp", "Product"].map((h) => <th key={h} className="px-4 py-3 text-start font-medium">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {shown.slice(0, 500).map((r) => (
                  <tr key={r.email || r.phone} className="border-t border-slate-200/60 dark:border-slate-700/50">
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">{r.email || "WhatsApp only"}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600 dark:text-slate-300">{fmt(r.date)}</td>
                    <td className="px-4 py-3"><div className="flex flex-wrap gap-1.5">{r.sources.map((s) => <span key={s} className={`rounded-full px-2 py-0.5 text-xs ${s === "popup" ? glassTone.info : glassTone.neutral}`}>{srcLabel(s)}</span>)}</div></td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-300">{r.code || "—"}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300" dir="ltr">{r.phone || "—"}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{r.product || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {shown.length > 500 && <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">Showing the newest 500 of {shown.length}. The CSV has all of them.</p>}
        </>
      )}
    </div>
  );
}
