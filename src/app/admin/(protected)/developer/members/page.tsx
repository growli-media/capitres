import type { Metadata } from "next";
import { requireDeveloper } from "@/lib/admin/permissions";
import { listRecords } from "@/lib/server/records";
import { glassCard } from "../../../glass";
import { Chip, DevHeader, ago } from "../DevParts";

export const metadata: Metadata = { title: "Members & rewards" };
export const dynamic = "force-dynamic";

const mask = (e: unknown) => {
  const s = typeof e === "string" ? e : "";
  const [u, d] = s.split("@");
  return d ? `${u.slice(0, 2)}•••@${d}` : "—";
};

const lastWeek = (rows: { createdAt: string }[]) => {
  const since = Date.now() - 7 * 864e5;
  return rows.filter((r) => new Date(r.createdAt).getTime() > since).length;
};

/** Where sign-ups stand today and what the bonus program still needs. The numbers are real (read only); the program
 * itself is not built yet, so its rules below are a proposal to agree with the client. */
export default async function MembersPage() {
  await requireDeveloper();
  const [news, notify] = await Promise.all([listRecords("newsletter", 500).catch(() => []), listRecords("restock-notify", 500).catch(() => [])]);
  const recent = lastWeek(news);

  const stages = [
    { t: "Registration", s: "Not built", d: "Today a visitor can only join the newsletter (email only). There is no customer account or login on the store." },
    { t: "Welcome offer", s: "Not built", d: "10% off the first order after joining. A signup popup and a single-use promo code (promo codes already exist in the dashboard)." },
    { t: "Bonus program", s: "Not built", d: "Points on every paid order that turn into a discount. Needs registration first, so points belong to a person." },
    { t: "Send it", s: "Waiting", d: "ManyChat for WhatsApp and Instagram, and Resend for email. Both are still to be linked." },
  ];
  const rules = [
    ["Join", "Free. Name, WhatsApp number and email. A 6-digit code on WhatsApp proves the number."],
    ["Welcome", "10% off the first order, used once."],
    ["Earn", "1 point for every 1,000 IQD paid (after discounts). Points are added when the order is paid."],
    ["Spend", "100 points = 5,000 IQD off. Applied at checkout like a promo code."],
    ["Early access", "Members get private pre-order links first (the pre-order tool)."],
  ];

  return (
    <div>
      <DevHeader title="Members & rewards" intro="Registration and the bonus program. Real sign-up numbers on top; the program below is a proposal until you and the client agree the rules." />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[["Newsletter sign-ups", news.length], ["Last 7 days", recent], ["Restock requests", notify.length], ["Customer accounts", 0]].map(([k, v]) => (
          <div key={k as string} className={`${glassCard} p-4`}><p className="text-xs text-slate-500 dark:text-slate-400">{k}</p><p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">{v}</p></div>
        ))}
      </div>

      <section className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stages.map((s, i) => (
          <div key={s.t} className={`${glassCard} p-4`}>
            <div className="flex items-center justify-between"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1B3445] text-[11px] font-bold text-white dark:bg-[#8FC7EF] dark:text-[#0B1620]">{i + 1}</span><Chip tone={s.s === "Waiting" ? "warning" : "neutral"}>{s.s}</Chip></div>
            <p className="mt-3 font-semibold text-slate-900 dark:text-slate-100">{s.t}</p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{s.d}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={`${glassCard} p-5`}>
          <div className="flex items-center justify-between"><h2 className="font-semibold text-slate-900 dark:text-slate-100">Proposed rules</h2><Chip tone="warning">Draft</Chip></div>
          <dl className="mt-3 divide-y divide-white/30 dark:divide-white/10">
            {rules.map(([k, v]) => (<div key={k} className="grid grid-cols-[110px_1fr] gap-3 py-2.5 text-sm"><dt className="font-medium text-slate-800 dark:text-slate-200">{k}</dt><dd className="text-slate-600 dark:text-slate-300">{v}</dd></div>))}
          </dl>
        </section>
        <section className={`${glassCard} p-5`}>
          <h2 className="font-semibold text-slate-900 dark:text-slate-100">Latest newsletter sign-ups</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Emails are partly hidden.</p>
          {news.length === 0 ? <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">No sign-ups yet.</p> : (
            <ul className="mt-3 divide-y divide-white/30 dark:divide-white/10">
              {news.slice(0, 8).map((r) => (<li key={r.id} className="flex items-center justify-between py-2 text-sm"><span className="text-slate-800 dark:text-slate-200">{mask(r.payload.email)}</span><span className="text-xs text-slate-500 dark:text-slate-400">{ago(r.createdAt)}</span></li>))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
