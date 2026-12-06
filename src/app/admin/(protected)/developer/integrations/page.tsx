import type { Metadata } from "next";
import { requireDeveloper } from "@/lib/admin/permissions";
import { ENDPOINTS, integrationStatus, type Link } from "@/lib/admin/integrations";
import { sql } from "@/lib/db/client";
import { glassCard } from "../../../glass";
import { Chip, DevHeader } from "../DevParts";

export const metadata: Metadata = { title: "APIs & links" };
export const dynamic = "force-dynamic";

const TONE: Record<Link, "success" | "warning" | "neutral"> = { linked: "success", partial: "warning", "not-linked": "neutral" };
const LABEL: Record<Link, string> = { linked: "Linked", partial: "Partly linked", "not-linked": "Not linked" };

async function probeDb() {
  const t0 = Date.now();
  const ok = await sql`select 1`.then(() => true).catch(() => false);
  return { ok, ms: Date.now() - t0 };
}

/** Which outside services are connected on THIS deployment, and every endpoint the site exposes. Only whether a key is
 * set is shown, never its value. */
export default async function IntegrationsPage() {
  await requireDeveloper();
  const items = integrationStatus();
  const { ok: dbOk, ms } = await probeDb();
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");
  const env = process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? "unknown";
  const groups = [...new Set(items.map((i) => i.group))];
  const count = (l: Link) => items.filter((i) => i.link === l && !i.planned).length;

  return (
    <div>
      <DevHeader title="APIs & links" intro={`What is connected and what is not, on this deployment (${env}). Environment variables are checked for presence only, so no key or secret is ever shown.`} />
      {env !== "production" && (
        <div className={`${glassCard} mb-6 p-4 text-sm text-slate-700 dark:text-slate-200`}>
          <b>You are on the preview, not the real site.</b> Some keys (for example Wayl payments, shipping and email) are saved in Vercel only for the real site, so this page can say &ldquo;Not linked&rdquo; for things that do work live. Open the same page on the real site to see the true status.
        </div>
      )}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className={`${glassCard} p-4`}><p className="text-xs text-slate-500 dark:text-slate-400">Linked</p><p className="mt-1 text-2xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">{count("linked")}</p></div>
        <div className={`${glassCard} p-4`}><p className="text-xs text-slate-500 dark:text-slate-400">Partly linked</p><p className="mt-1 text-2xl font-bold text-amber-600 tabular-nums dark:text-amber-400">{count("partial")}</p></div>
        <div className={`${glassCard} p-4`}><p className="text-xs text-slate-500 dark:text-slate-400">Not linked</p><p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">{count("not-linked")}</p></div>
        <div className={`${glassCard} p-4`}><p className="text-xs text-slate-500 dark:text-slate-400">Database</p><p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">{dbOk ? `${ms} ms` : "Down"}</p></div>
      </div>

      {groups.map((g) => (
        <section key={g} className="mb-6">
          <h2 className="mb-2 text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">{g}</h2>
          <div className="grid gap-3 lg:grid-cols-2">
            {items.filter((i) => i.group === g).map((i) => (
              <article key={i.id} className={`${glassCard} p-4`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0"><p className="font-semibold text-slate-900 dark:text-slate-100">{i.name}</p><p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{i.powers}</p></div>
                  <Chip tone={TONE[i.link]}>{i.planned ? "Planned" : LABEL[i.link]}</Chip>
                </div>
                <ul className="mt-3 space-y-1">
                  {[...i.required.map((k) => [k, true] as const), ...(i.optional ?? []).map((k) => [k, false] as const)].map(([k, req]) => {
                    const set = i.have.includes(k);
                    return (
                      <li key={k} className="flex items-center justify-between gap-2 text-xs">
                        <code className="truncate rounded bg-slate-900/5 px-1.5 py-0.5 text-slate-700 dark:bg-white/10 dark:text-slate-300">{k}</code>
                        <span className={set ? "font-semibold text-emerald-600 dark:text-emerald-400" : req ? "font-semibold text-rose-600 dark:text-rose-400" : "text-slate-400"}>{set ? "Set" : req ? "Missing" : "Optional"}</span>
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">Used in: {i.where}{i.note ? ` · ${i.note}` : ""}</p>
              </article>
            ))}
          </div>
        </section>
      ))}

      <section className={`${glassCard} p-5`}>
        <h2 className="font-semibold text-slate-900 dark:text-slate-100">Endpoints</h2>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">Every route the site exposes. Webhooks and cron are the ones other services call.</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead><tr className="text-start text-xs text-slate-500 dark:text-slate-400"><th className="py-2 text-start font-medium">Address</th><th className="text-start font-medium">Methods</th><th className="text-start font-medium">Type</th><th className="text-start font-medium">What it does</th></tr></thead>
            <tbody className="divide-y divide-white/30 dark:divide-white/10">
              {ENDPOINTS.map((e) => (
                <tr key={e.path}>
                  <td className="py-2 pe-3"><code className="text-xs text-slate-800 dark:text-slate-200">{site}{e.path}</code></td>
                  <td className="pe-3 text-xs text-slate-600 dark:text-slate-300">{e.methods.join(", ")}</td>
                  <td className="pe-3"><Chip tone={e.kind === "webhook" ? "warning" : e.kind === "cron" ? "success" : "neutral"}>{e.kind}</Chip></td>
                  <td className="text-slate-600 dark:text-slate-300">{e.what}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
