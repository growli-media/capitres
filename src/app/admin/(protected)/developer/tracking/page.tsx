import type { Metadata } from "next";
import { requireDeveloper } from "@/lib/admin/permissions";
import { glassCard } from "../../../glass";
import { DevHeader } from "../DevParts";
import ApplyButton from "./ApplyButton";
import { trackingStatus } from "./actions";

export const metadata: Metadata = { title: "Database update" };
export const dynamic = "force-dynamic";

export default async function TrackingUpdatePage() {
  await requireDeveloper();
  const st = await trackingStatus().catch(() => null);
  return (
    <div className="space-y-6">
      <DevHeader title="Database update" intro="Two additive changes: detailed visit tracking (taps, scrolling, time on page, forms, cart actions) and a table that backs up customers' carts. Nothing existing is changed." />
      <section className={`${glassCard} space-y-3 p-5`}>
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Status</h2>
        {st ? (
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Detailed tracking: <b>{st.tracking ? "on" : "not applied yet"}</b>. Cart backup: <b>{st.carts ? "on" : "not applied yet"}</b>.
            <span className="block text-xs text-slate-500">Right now: {st.events} events, {st.visits} visits, {st.orders} orders.</span>
          </p>
        ) : (
          <p className="text-sm text-red-600 dark:text-red-300">Could not read the database.</p>
        )}
      </section>
      {st && !st.applied && (
        <section className={`${glassCard} space-y-3 p-5`}>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">What the button does</h2>
          <ul className="list-disc space-y-1 ps-5 text-sm text-slate-600 dark:text-slate-300">
            <li>Adds one empty text column called detail to the visit events table, and widens its list of allowed event types.</li>
            <li>Creates a new, empty carts table that stores a copy of every cart.</li>
                        <li>Deletes and edits nothing. It counts events, visits and orders before and after, and cancels if any number differs.</li>
          </ul>
          <ApplyButton />
        </section>
      )}
    </div>
  );
}
