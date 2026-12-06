import type { Metadata } from "next";
import { requirePermission } from "@/lib/admin/permissions";
import { getSessions } from "@/lib/admin/sessions";
import SessionsView from "./SessionsView";

export const metadata: Metadata = { title: "Sessions" };
export const dynamic = "force-dynamic";

/** Every visit broken into sessions: where the person came from (Instagram, search, direct), each page and product
 * they opened, how long they stayed on each, and whether they added to cart or bought. Read only. */
export default async function SessionsPage() {
  await requirePermission("analytics");
  const sessions = await getSessions(14).catch(() => []);
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Sessions</h1>
      <p className="mt-1 mb-6 max-w-3xl text-sm text-slate-500 dark:text-slate-400">The journey of each visit over the last 14 days. Open one to see every step and how long it took.</p>
      <SessionsView sessions={sessions} />
    </div>
  );
}
