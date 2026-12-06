import type { Metadata } from "next";
import { requireDeveloper } from "@/lib/admin/permissions";
import { listUsers } from "@/lib/admin/users";
import { listAllowlist } from "@/lib/admin/allowlist";
import { sql } from "@/lib/db/client";
import { PERMISSION_LABELS } from "@/lib/admin/permissions-shared";
import { glassCard } from "../../../glass";
import { Chip, DevHeader, ago } from "../DevParts";

export const metadata: Metadata = { title: "Team overview" };
export const dynamic = "force-dynamic";

/** Read-only picture of every person on the team: who they are, what they can reach, how secure the account is and
 * what they did lately. No password hashes or 2FA secrets are ever read into this page. */
export default async function DevTeamPage() {
  await requireDeveloper();
  const [users, allow, activity] = await Promise.all([
    listUsers(),
    listAllowlist(),
    sql<{ actor_name: string; n: number; last: string }[]>`
      select actor_name, count(*)::int as n, max(created_at)::text as last
      from admin_activity_log where created_at > now() - interval '30 days' group by actor_name`.catch(() => []),
  ]);
  const act = new Map(activity.map((a) => [a.actor_name, a]));
  const pending = allow.filter((a) => !a.hasAccount);
  const active = users.filter((u) => !u.disabled).length;

  return (
    <div>
      <DevHeader title="Team overview" intro="Everyone with, or waiting for, a dashboard account. Read only. Manage access from the normal Team page." />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[["Accounts", users.length], ["Active", active], ["Waiting to sign up", pending.length], ["Without 2FA", users.filter((u) => !u.totpEnabled && !u.disabled).length]].map(([k, v]) => (
          <div key={k as string} className={`${glassCard} p-4`}><p className="text-xs text-slate-500 dark:text-slate-400">{k}</p><p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">{v}</p></div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {users.map((u) => {
          const name = [u.firstName, u.lastName].filter(Boolean).join(" ") || u.email;
          const a = act.get(name);
          const locked = u.lockedUntil && new Date(u.lockedUntil) > new Date();
          return (
            <article key={u.id} className={`${glassCard} p-5`}>
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1B3445] text-sm font-bold text-white dark:bg-[#8FC7EF] dark:text-[#0B1620]">{name.slice(0, 1).toUpperCase()}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-900 dark:text-slate-100">{name}</p>
                  <p className="truncate text-sm text-slate-500 dark:text-slate-400">{u.email}</p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{[u.role, u.company].filter(Boolean).join(" · ") || "No role set"}{u.phone ? ` · ${u.phone}` : ""}</p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {u.isOwner && <Chip tone="success">Owner</Chip>}
                {u.fullAccess && <Chip tone="success">Full access</Chip>}
                {u.disabled ? <Chip tone="danger">Disabled</Chip> : <Chip tone="neutral">Enabled</Chip>}
                {u.totpEnabled ? <Chip tone="success">2FA on</Chip> : <Chip tone="warning">2FA not set up</Chip>}
                {locked && <Chip tone="danger">Locked out</Chip>}
                {u.failedAttempts > 0 && <Chip tone="warning">{u.failedAttempts} failed sign-ins</Chip>}
              </div>
              <dl className="mt-4 grid grid-cols-3 gap-3 text-xs">
                <div><dt className="text-slate-500 dark:text-slate-400">Joined</dt><dd className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">{ago(u.createdAt)}</dd></div>
                <div><dt className="text-slate-500 dark:text-slate-400">Last action</dt><dd className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">{ago(a?.last)}</dd></div>
                <div><dt className="text-slate-500 dark:text-slate-400">Actions, 30 days</dt><dd className="mt-0.5 font-medium text-slate-800 tabular-nums dark:text-slate-200">{a?.n ?? 0}</dd></div>
              </dl>
              <div className="mt-4 border-t border-white/30 pt-3 dark:border-white/10">
                <p className="mb-1.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">Can reach</p>
                {u.isOwner || u.fullAccess ? (
                  <p className="text-xs text-slate-600 dark:text-slate-300">Everything in the dashboard.</p>
                ) : u.permissions.length ? (
                  <div className="flex flex-wrap gap-1.5">{u.permissions.map((p) => <span key={p} className="rounded-md bg-slate-900/5 px-2 py-0.5 text-[11px] text-slate-700 dark:bg-white/10 dark:text-slate-300">{PERMISSION_LABELS[p] ?? p}</span>)}</div>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">Nothing yet. A new member sees no sections until access is granted.</p>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {pending.length > 0 && (
        <section className={`${glassCard} mt-6 p-5`}>
          <h2 className="font-semibold text-slate-900 dark:text-slate-100">Approved, not signed up yet</h2>
          <ul className="mt-3 divide-y divide-white/30 dark:divide-white/10">
            {pending.map((p) => (
              <li key={p.email} className="flex items-center justify-between gap-3 py-2 text-sm"><span className="text-slate-800 dark:text-slate-200">{p.email}</span><span className="text-xs text-slate-500 dark:text-slate-400">approved {ago(p.createdAt)}</span></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
