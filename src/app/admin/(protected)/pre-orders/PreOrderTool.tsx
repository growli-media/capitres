"use client";

import { useState } from "react";
import { ArrowSquareOut, Check, Clock, Copy, Sparkle, WhatsappLogo } from "@phosphor-icons/react";
import { glassButtonSecondary, glassCard, glassInput } from "../../glass";

type Status = "Ordered" | "Opened" | "Sent" | "Expired" | "New";
type Row = { name: string; phone: string; code: string; status: Status; item: string; left: string };

const SAMPLE: Row[] = [
  { name: "Ali H.", phone: "+964 750 ••• 4821", code: "k7Qm3xRt9aBc", status: "Ordered", item: "Iraq 84 Jersey · L", left: "—" },
  { name: "Zainab M.", phone: "+964 771 ••• 0937", code: "Vd28LwPaQe4N", status: "Opened", item: "—", left: "2 days left" },
  { name: "Omar K.", phone: "+964 780 ••• 5512", code: "Qx9s1HbEuT7y", status: "Sent", item: "—", left: "6 days left" },
  { name: "Sara A.", phone: "+964 750 ••• 7706", code: "Mt4c7ZyKo2Rd", status: "Ordered", item: "Heritage Tee · M", left: "—" },
  { name: "Hassan R.", phone: "+964 770 ••• 3349", code: "Ba6j2NfWvX8h", status: "Expired", item: "—", left: "Expired" },
  { name: "Noor T.", phone: "+964 782 ••• 1180", code: "Ge5w9CqDxL3m", status: "Opened", item: "—", left: "4 days left" },
];
const STATUS_STYLE: Record<Status, string> = {
  Ordered: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  Opened: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  Sent: "bg-slate-500/15 text-slate-600 dark:text-slate-300",
  Expired: "bg-red-500/15 text-red-600 dark:text-red-300",
  New: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
};

const field = `h-10 w-full px-3 ${glassInput}`;
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
const makeCode = () => {
  const b = new Uint8Array(12);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => ALPHABET[x % ALPHABET.length]).join("");
};
const maskPhone = (p: string) => {
  const d = p.replace(/\D/g, "");
  return d.length >= 7 ? `+${d.slice(0, 3)} ${d.slice(3, 6)} ••• ${d.slice(-4)}` : p || "—";
};

/** Link generator + table. DEMO: a generated link opens the customer-page preview and carries the name, discount
 * and days in the link itself. Nothing is stored; the real one-per-customer links come with the live feature. */
export default function PreOrderTool() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [discount, setDiscount] = useState("10000");
  const [days, setDays] = useState("7");
  const [rows, setRows] = useState<Row[]>(SAMPLE);
  const [result, setResult] = useState<{ url: string; name: string; phone: string; days: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const generate = (e: React.FormEvent) => {
    e.preventDefault();
    const code = makeCode();
    const d = Math.max(0, Math.min(100000, Number(discount) || 0));
    const n = Math.max(1, Math.min(30, Number(days) || 7));
    const q = new URLSearchParams({ c: code, n: name.trim() || "friend", d: String(d), e: String(n) });
    const url = `${window.location.origin}/en/pre-order/demo?${q.toString()}`;
    setResult({ url, name: name.trim(), phone, days: String(n) });
    setCopied(false);
    setRows((r) => [{ name: name.trim() || "New customer", phone: maskPhone(phone), code, status: "New", item: "—", left: `${n} days left` }, ...r]);
  };

  const copy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.url);
    } catch {
      const t = document.createElement("textarea");
      t.value = result.url;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const wa = result
    ? `https://wa.me/${result.phone.replace(/\D/g, "")}?text=${encodeURIComponent(
        `Hi${result.name ? " " + result.name : ""}, your private Capitres pre-order is ready. It's only for you and expires in ${result.days} days: ${result.url}`,
      )}`
    : "#";

  return (
    <div className="space-y-6">
      <section className={`${glassCard} p-5`}>
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Create a private link</h2>
        <form onSubmit={generate} className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="block text-sm"><span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Customer name</span><input value={name} onChange={(e) => setName(e.target.value)} maxLength={30} placeholder="Ali H." className={field} /></label>
          <label className="block text-sm"><span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">WhatsApp number</span><input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="+964 750 000 0000" className={field} /></label>
          <label className="block text-sm"><span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Discount (IQD)</span><input value={discount} onChange={(e) => setDiscount(e.target.value.replace(/\D/g, ""))} inputMode="numeric" className={field} /></label>
          <label className="block text-sm"><span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Link expires after (days)</span><input value={days} onChange={(e) => setDays(e.target.value.replace(/\D/g, ""))} inputMode="numeric" className={field} /></label>
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
            <button type="submit" className="flex h-11 cursor-pointer items-center gap-2 rounded-full bg-gradient-to-b from-[#2A4A61] to-[#1B3445] px-6 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(27,52,69,0.8)] transition-transform hover:scale-[1.02] dark:from-[#8FC7EF] dark:to-[#6fb1de] dark:text-[#0B1620]">
              <Sparkle size={16} weight="fill" /> Generate link
            </button>
            <span className="text-xs text-slate-500 dark:text-slate-400">Unguessable code, one customer, expires on its own.</span>
          </div>
        </form>

        {result && (
          <div className="mt-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300"><Check size={16} weight="bold" /> Link ready: copy it and send it</p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input readOnly value={result.url} onFocus={(e) => e.currentTarget.select()} dir="ltr" className={`${field} font-mono text-xs`} />
              <button type="button" onClick={copy} className="flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#1B3445] px-5 text-sm font-semibold text-white dark:bg-[#8FC7EF] dark:text-[#0B1620]">
                {copied ? <Check size={15} weight="bold" /> : <Copy size={15} />} {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <a href={wa} target="_blank" rel="noopener noreferrer" aria-disabled={!result.phone.replace(/\D/g, "")} className={`flex h-9 items-center gap-2 px-4 text-sm font-medium text-slate-700 dark:text-slate-200 ${glassButtonSecondary} ${result.phone.replace(/\D/g, "") ? "" : "pointer-events-none opacity-50"}`}><WhatsappLogo size={15} /> Send on WhatsApp</a>
              <a href={result.url} target="_blank" rel="noopener noreferrer" className={`flex h-9 items-center gap-2 px-4 text-sm font-medium text-slate-700 dark:text-slate-200 ${glassButtonSecondary}`}><ArrowSquareOut size={15} /> Open what the customer sees</a>
            </div>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">Demo link: it shows the customer page with this name and discount. It is not stored, and the product shown is a sample.</p>
          </div>
        )}
      </section>

      <section className={`${glassCard} overflow-hidden`}>
        <div className="flex items-center justify-between px-5 pt-5 pb-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Private links</h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">Sample data</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[11px] tracking-wider text-slate-500 uppercase dark:text-slate-400">
                <th className="px-5 py-2 text-start font-semibold">Customer</th>
                <th className="px-3 py-2 text-start font-semibold">Code</th>
                <th className="px-3 py-2 text-start font-semibold">Status</th>
                <th className="px-3 py-2 text-start font-semibold">Chose</th>
                <th className="px-5 py-2 text-start font-semibold">Time</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.code} className="border-t border-slate-300/30 dark:border-white/10">
                  <td className="px-5 py-3"><p className="font-medium text-slate-800 dark:text-slate-100">{r.name}</p><p className="text-xs text-slate-500 dark:text-slate-400">{r.phone}</p></td>
                  <td className="px-3 py-3 font-mono text-xs text-slate-500 dark:text-slate-400">{r.code.slice(0, 4)}••••{r.code.slice(-3)}</td>
                  <td className="px-3 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLE[r.status]}`}>{r.status}</span></td>
                  <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{r.item}</td>
                  <td className="px-5 py-3 text-slate-500 dark:text-slate-400"><span className="inline-flex items-center gap-1"><Clock size={12} />{r.left}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
