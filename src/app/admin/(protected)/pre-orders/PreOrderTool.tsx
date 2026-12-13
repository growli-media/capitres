"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowClockwise, ArrowSquareOut, Check, CheckCircle, Clock, Copy, WhatsappLogo } from "@phosphor-icons/react";
import { glassButtonSecondary, glassCard, glassInput } from "../../glass";
import PhoneFrame from "../components/PhoneFrame";
import { BrowserFrame, DeviceToggle, type Device } from "../components/DeviceFrame";
import LookThumb from "@/components/preorder/LookThumb";
import PrivateOffer from "@/components/preorder/PrivateOffer";
import { OFFER_DESIGNS, type OfferDesign, type OfferLang, type OfferProduct } from "@/components/preorder/types";
import type { PreorderRow, LinkStatus } from "@/lib/preorder/store";
import { createLink, closeLink } from "./actions";

const STATUS_STYLE: Record<LinkStatus, string> = {
  Ordered: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  Opened: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  Sent: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
  Expired: "bg-red-500/15 text-red-600 dark:text-red-300",
  Closed: "bg-slate-500/15 text-slate-600 dark:text-slate-300",
};
const LAST_PRODUCT = "capitres-preorder-last-product";
/** Status-bar colour that matches the top of each look. */
const BAR: Record<OfferDesign, { bg: string; tone: "light" | "dark" }> = {
  classic: { bg: "#f4f3ef", tone: "dark" }, noir: { bg: "#0a0a0a", tone: "light" }, atelier: { bg: "#ece6dc", tone: "dark" },
  matchday: { bg: "#0B1620", tone: "light" }, stadium: { bg: "#050c13", tone: "light" }, poster: { bg: "#8FC7EF", tone: "dark" },
  pitch: { bg: "#0b3d2a", tone: "light" }, gazette: { bg: "#efe9db", tone: "dark" }, vault: { bg: "#0a0a0a", tone: "light" }, iraq90: { bg: "#f3f3f1", tone: "dark" }, iraq90swipe: { bg: "#f3f3f1", tone: "dark" },
};
const LAST_DESIGN = "capitres-preorder-last-design";

const field = `h-11 w-full px-3 ${glassInput}`;
const maskPhone = (p: string) => {
  const d = p.replace(/\D/g, "");
  return d.length >= 7 ? `+${d.slice(0, 3)} ${d.slice(3, 6)} ••• ${d.slice(-4)}` : p || "—";
};
const iqd = (n: number) => n.toLocaleString("en-US");

function StepTitle({ n, title, hint }: { n: number; title: string; hint?: string }) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1B3445] text-xs font-bold text-white dark:bg-[#8FC7EF] dark:text-[#0B1620]">{n}</span>
      <div>
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
        {hint && <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
      </div>
    </div>
  );
}

/** Choose product, choose the look, enter the customer, create the link. Links are saved, expire, and carry their own
 * one-use discount code. The list below is the real list. */
export default function PreOrderTool({ products, rows, defaultName = "", depositDefault = 100 }: { products: OfferProduct[]; rows: PreorderRow[]; defaultName?: string; depositDefault?: number }) {
  const router = useRouter();
  const [pending, startCreate] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const [lastSlug, setLastSlug] = useState<string | null>(null);
  const [slug, setSlug] = useState<string | null>(null);
  const [design, setDesign] = useState<OfferDesign>("classic");
  const [lang, setLang] = useState<OfferLang>("en");
  const [replay, setReplay] = useState(0);
  const [device, setDevice] = useState<Device>("mobile");
  const [name, setName] = useState(defaultName);
  const [phone, setPhone] = useState("");
  const [discount, setDiscount] = useState("10000");
  const [days, setDays] = useState("7");
  const [deposit, setDeposit] = useState(String(depositDefault));

  const [maxQty, setMaxQty] = useState("3");
  const [result, setResult] = useState<{ url: string; name: string; phone: string; days: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [rowCopied, setRowCopied] = useState<string | null>(null);

  useEffect(() => {
    // Remembered choices live in this browser only.
    try {
      const p = localStorage.getItem(LAST_PRODUCT);
      const d = localStorage.getItem(LAST_DESIGN);
      /* eslint-disable react-hooks/set-state-in-effect */
      if (p) setLastSlug(p);
      if (d === "noir" || d === "atelier" || d === "matchday") setDesign(d);
      /* eslint-enable react-hooks/set-state-in-effect */
    } catch {}
  }, []);

  const ordered = useMemo(() => {
    const list = [...products];
    if (lastSlug) {
      const i = list.findIndex((p) => p.slug === lastSlug);
      if (i > 0) list.unshift(list.splice(i, 1)[0]);
    }
    return list;
  }, [products, lastSlug]);

  const product = products.find((p) => p.slug === slug) ?? null;
  const d = Math.max(0, Math.min(100000, Number(discount) || 0));
  const nDays = Math.max(1, Math.min(30, Number(days) || 7));
  const dep = deposit === "" ? 0 : Math.max(0, Math.min(100, Number(deposit) || 0));
  const nQty = Math.max(1, Math.min(10, Number(maxQty) || 3));

  const pickDesign = (v: OfferDesign) => {
    setDesign(v);
    setReplay((r) => r + 1);
    try { localStorage.setItem(LAST_DESIGN, v); } catch {}
  };

  const generate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!product || pending) return;
    setErr(null);
    startCreate(async () => {
      const r = await createLink({ name: name.trim(), phone, slug: product.slug, design, lang, discount: d, days: nDays, maxQty: nQty, deposit: dep });
      if (!r.ok) return setErr(r.error);
      setResult({ url: `${window.location.origin}${r.path}`, name: name.trim(), phone, days: String(nDays) });
      setCopied(false);
      setLastSlug(product.slug);
      try { localStorage.setItem(LAST_PRODUCT, product.slug); } catch {}
      router.refresh();
    });
  };

  const copyRow = async (r: PreorderRow) => {
    const url = `${window.location.origin}/${r.lang}/o?c=${r.code}`;
    try { await navigator.clipboard.writeText(url); } catch {}
    setRowCopied(r.code);
    setTimeout(() => setRowCopied((c) => (c === r.code ? null : c)), 2000);
  };
  const close = (r: PreorderRow) => {
    if (!window.confirm(`Close the link for ${r.name || "this customer"}? It stops working right away.`)) return;
    startCreate(async () => { await closeLink(r.code); router.refresh(); });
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

  const hasPhone = !!result?.phone.replace(/\D/g, "");
  const wa = result
    ? `https://wa.me/${result.phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi${result.name ? " " + result.name : ""}, your private Capitres pre-order is ready. It's only for you and closes in ${result.days} days: ${result.url}`)}`
    : "#";

  return (
    <div className={`grid grid-cols-[minmax(0,1fr)] gap-8 ${device === "mobile" ? "xl:grid-cols-[minmax(0,1fr)_420px]" : ""}`}>
      <div className="space-y-6">
        {/* 1 · product */}
        <section className={`${glassCard} p-5`}>
          <StepTitle n={1} title="Choose the product" hint="This is what the customer will see first. Your last product comes first next time." />
          {products.length === 0 ? (
            <p className="text-sm text-slate-500">No products yet.</p>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-4">
              {ordered.map((p) => {
                const on = p.slug === slug;
                const isLast = p.slug === lastSlug;
                return (
                  <li key={p.slug}>
                    <button
                      type="button"
                      onClick={() => { setSlug(p.slug); setReplay((r) => r + 1); }}
                      aria-pressed={on}
                      className={`group relative block w-full cursor-pointer overflow-hidden rounded-2xl border text-start transition-all ${on ? "border-[#1B3445] ring-2 ring-[#1B3445] dark:border-[#8FC7EF] dark:ring-[#8FC7EF]" : "border-white/40 hover:border-[#5A7387] dark:border-white/10"}`}
                    >
                      <span className="relative block aspect-[4/5] bg-slate-300/40 dark:bg-white/5">
                        {p.image && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.image} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                        )}
                        {p.hidden && <span className="absolute end-2 bottom-2 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-slate-700 backdrop-blur">Hidden from shop</span>}
                        {isLast && <span className="absolute start-2 top-2 flex items-center gap-1 rounded-full bg-[#0B1620]/85 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-white backdrop-blur"><Clock size={11} /> Last used</span>}
                        {on && <span className="absolute end-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#1B3445] text-white dark:bg-[#8FC7EF] dark:text-[#0B1620]"><Check size={13} weight="bold" /></span>}
                      </span>
                      <span className="block bg-white/50 px-3 py-2.5 dark:bg-white/5">
                        <span className="block truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{p.title.en}</span>
                        <span className="block text-xs text-slate-500 dark:text-slate-400">IQD {iqd(p.price)}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* 2 · look */}
        <section className={`${glassCard} p-5`}>
          <StepTitle n={2} title="Choose the look" hint="Tap one and watch the preview. The same page opens for the customer." />
          <div className="grid gap-3 sm:grid-cols-2">
            {[...OFFER_DESIGNS].sort((a, b) => (a.id === "classic" ? -1 : b.id === "classic" ? 1 : 0)).map((o) => {
              const on = o.id === design;
              const star = o.id === "classic";
              return (
                <button key={o.id} type="button" aria-pressed={on} onClick={() => pickDesign(o.id)} className={`cursor-pointer rounded-2xl border p-3 text-start transition-all ${star ? "sm:col-span-2" : ""} ${on ? "border-[#1B3445] bg-[#1B3445]/10 ring-2 ring-[#1B3445] dark:border-[#8FC7EF] dark:bg-[#8FC7EF]/10 dark:ring-[#8FC7EF]" : "border-white/40 hover:border-[#5A7387] dark:border-white/10"}`}>
                  <LookThumb design={o.id} image={product?.image ?? null} big={star} />
                  <span className="mt-3 flex items-center gap-2 px-1">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{o.name}</span>
                    {star && <span className="rounded-full bg-[#1B3445] px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase dark:bg-[#8FC7EF] dark:text-[#0B1620]">Recommended</span>}
                  </span>
                  <span className="mt-0.5 block px-1 pb-1 text-xs text-slate-500 dark:text-slate-400">{o.note}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3 · customer */}
        <section className={`${glassCard} p-5`}>
          <StepTitle n={3} title="Who is it for?" />
          <form onSubmit={generate} className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm"><span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Customer name</span><input value={name} onChange={(e) => setName(e.target.value)} maxLength={30} placeholder="Ali" className={field} /></label>
            <label className="block text-sm"><span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">WhatsApp number</span><input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="+964 750 000 0000" className={field} /></label>
            <label className="block text-sm"><span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Discount (IQD)</span><input value={discount} onChange={(e) => setDiscount(e.target.value.replace(/\D/g, ""))} inputMode="numeric" className={field} /></label>
            <label className="block text-sm"><span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Link closes after (days)</span><input value={days} onChange={(e) => setDays(e.target.value.replace(/\D/g, ""))} inputMode="numeric" className={field} /></label>
            <label className="block text-sm"><span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Deposit to pay now through Wayl (% of the total, 0 = pay on delivery)</span><input value={deposit} onChange={(e) => setDeposit(e.target.value.replace(/\D/g, "").slice(0, 3))} inputMode="numeric" className={field} /></label>
            <label className="block text-sm"><span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Most pieces one person can order</span><input value={maxQty} onChange={(e) => setMaxQty(e.target.value.replace(/\D/g, "").slice(0, 2))} inputMode="numeric" className={field} /></label>
            {err && <p role="alert" className="text-sm font-medium text-red-600 sm:col-span-2 dark:text-red-400">{err}</p>}
            <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
              <button
                type="submit"
                disabled={!product || pending}
                className="flex h-12 cursor-pointer items-center gap-3 rounded-full bg-gradient-to-b from-[#2A4A61] to-[#1B3445] ps-4 pe-6 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(27,52,69,0.8)] transition-transform hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:scale-100 dark:from-[#8FC7EF] dark:to-[#6fb1de] dark:text-[#0B1620]"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 dark:bg-[#0B1620]/15">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/brand/capitres-c-mark.svg" alt="" className="h-auto w-4 dark:invert" />
                </span>
                {pending ? "Creating..." : "Create private link"}
              </button>
              <span className="text-xs text-slate-500 dark:text-slate-400">{product ? `For ${product.title.en}, ${OFFER_DESIGNS.find((o) => o.id === design)?.name} look.` : "Choose a product first."}</span>
            </div>
          </form>

          {result && (
            <div className="mt-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300"><CheckCircle size={17} weight="fill" /> Link ready. Copy it and send it.</p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input readOnly value={result.url} onFocus={(e) => e.currentTarget.select()} dir="ltr" className={`${field} font-mono text-xs`} />
                <button type="button" onClick={copy} className="flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#1B3445] px-5 text-sm font-semibold text-white dark:bg-[#8FC7EF] dark:text-[#0B1620]">
                  {copied ? <Check size={15} weight="bold" /> : <Copy size={15} />} {copied ? "Copied" : "Copy"}
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <a href={wa} target="_blank" rel="noopener noreferrer" aria-disabled={!hasPhone} className={`flex h-9 items-center gap-2 px-4 text-sm font-medium text-slate-700 dark:text-slate-200 ${glassButtonSecondary} ${hasPhone ? "" : "pointer-events-none opacity-50"}`}><WhatsappLogo size={15} /> Send on WhatsApp</a>
                <a href={result.url} target="_blank" rel="noopener noreferrer" className={`flex h-9 items-center gap-2 px-4 text-sm font-medium text-slate-700 dark:text-slate-200 ${glassButtonSecondary}`}><ArrowSquareOut size={15} /> Open what the customer sees</a>
              </div>
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">Saved. The link closes by itself after {result.days} days, and its discount code works once.</p>
            </div>
          )}
        </section>

        {/* table */}
        <section className={`${glassCard} overflow-hidden`}>
          <div className="flex items-center justify-between px-5 pt-5 pb-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Private links</h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">{rows.length} {rows.length === 1 ? "link" : "links"}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-[11px] tracking-wider text-slate-500 uppercase dark:text-slate-400">
                  <th className="px-5 py-2 text-start font-semibold">Customer</th>
                  <th className="px-3 py-2 text-start font-semibold">Status</th>
                  <th className="px-3 py-2 text-start font-semibold">Product</th>
                  <th className="px-3 py-2 text-start font-semibold">Time</th>
                  <th className="px-5 py-2" />
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && (
                  <tr><td colSpan={5} className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">No links yet. Create the first one above.</td></tr>
                )}
                {rows.map((r) => {
                  const live = r.status === "Sent" || r.status === "Opened";
                  const left = r.status === "Ordered" ? "Ordered" : r.status === "Closed" ? "Closed" : r.status === "Expired" ? "Expired" : `${Math.max(1, r.daysLeft)} days left`;
                  return (
                  <tr key={r.code} className="border-t border-slate-300/30 dark:border-white/10">
                    <td className="px-5 py-3"><p className="font-medium text-slate-800 dark:text-slate-100">{r.name || "—"}</p><p className="text-xs text-slate-500 dark:text-slate-400">{maskPhone(r.phone)}</p></td>
                    <td className="px-3 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLE[r.status]}`}>{r.status}</span></td>
                    <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{products.find((p) => p.slug === r.productSlug)?.title.en ?? r.productSlug}</td>
                    <td className="px-3 py-3 text-slate-500 dark:text-slate-400"><span className="inline-flex items-center gap-1"><Clock size={12} />{left}</span></td>
                    <td className="px-5 py-3 text-end whitespace-nowrap">
                      <button type="button" onClick={() => copyRow(r)} className="cursor-pointer rounded-full px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-white/50 dark:text-slate-200 dark:hover:bg-white/10">{rowCopied === r.code ? "Copied" : "Copy link"}</button>
                      {live && <button type="button" onClick={() => close(r)} disabled={pending} className="cursor-pointer rounded-full px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-500/10 disabled:opacity-50 dark:text-red-300">Close</button>}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Preview: the real customer page in a phone */}
      <aside className={device === "mobile" ? "xl:sticky xl:top-28 xl:self-start" : ""}>
        <DeviceToggle value={device} onChange={setDevice} />
        <div className="mb-3 flex flex-wrap items-center justify-center gap-1.5">
          {(["en", "ar", "ku"] as const).map((l) => (
            <button key={l} type="button" aria-pressed={lang === l} onClick={() => { setLang(l); setReplay((r) => r + 1); }} className={`h-8 cursor-pointer rounded-full px-3.5 text-xs font-medium ${lang === l ? "bg-[#1B3445] text-white dark:bg-[#8FC7EF] dark:text-[#0B1620]" : "bg-white/40 text-slate-600 dark:bg-white/10 dark:text-slate-300"}`}>{l === "en" ? "EN" : l === "ar" ? "عربي" : "کوردی"}</button>
          ))}
          <button type="button" onClick={() => setReplay((r) => r + 1)} className="flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-white/40 px-3.5 text-xs font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300"><ArrowClockwise size={13} /> Replay</button>
        </div>
        {device === "mobile" ? (
          <PhoneFrame barBg={BAR[design].bg} tone={BAR[design].tone} rtl={lang !== "en"}>
          {product ? (
            <PrivateOffer stickyTop={50} design={design} product={product} name={name} discount={d} days={nDays} deposit={dep} maxQty={nQty} code={result?.url.split("c=")[1]?.slice(0, 12) ?? "PREVIEW0000"} lang={lang} replayKey={replay} />
          ) : (
            <div className="flex h-[640px] items-center justify-center bg-gradient-to-b from-[#0f1a24] to-[#06101a] px-10 text-center text-sm text-white/55">Choose a product and the customer page appears here, exactly as they will see it.</div>
          )}
        </PhoneFrame>
        ) : (
          <BrowserFrame url={`capitres.com/${lang}/o`} bg={BAR[design].bg} rtl={lang !== "en"}>
          {product ? (
            <PrivateOffer design={design} product={product} name={name} discount={d} days={nDays} deposit={dep} maxQty={nQty} code={result?.url.split("c=")[1]?.slice(0, 12) ?? "PREVIEW0000"} lang={lang} replayKey={replay} />
          ) : (
            <div className="flex h-[640px] items-center justify-center bg-gradient-to-b from-[#0f1a24] to-[#06101a] px-10 text-center text-sm text-white/55">Choose a product and the customer page appears here, exactly as they will see it.</div>
          )}
        </BrowserFrame>
        )}
        <p className="mt-3 text-center text-xs text-slate-500 dark:text-slate-400">Live preview of the real page</p>
      </aside>
    </div>
  );
}
