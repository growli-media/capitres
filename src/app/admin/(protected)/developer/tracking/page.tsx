import type { Metadata } from "next";
import { requireDeveloper } from "@/lib/admin/permissions";
import { glassCard } from "../../../glass";
import { DevHeader } from "../DevParts";
import ApplyButton from "./ApplyButton";
import { trackingStatus } from "./actions";

export const metadata: Metadata = { title: "Tracking update" };
export const dynamic = "force-dynamic";

export default async function TrackingUpdatePage() {
  await requireDeveloper();
  const st = await trackingStatus().catch(() => null);
  return (
    <div className="space-y-6">
      <DevHeader title="Tracking update" intro="One additive database change that switches on detailed visit tracking (taps, scrolling, time on page, forms, cart actions)." />
      <section className={`${glassCard} space-y-3 p-5`}>
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Status</h2>
        {st ? (
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {st.applied ? "Applied. Detailed tracking is on." : "Not applied yet. The site records only page views, product views and add to cart."}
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
            <li>Adds one empty text column called detail to the visit events table.</li>
            <li>Widens the list of allowed event types. The original three stay allowed.</li>
            <li>Deletes and edits nothing. It counts events, visits and orders before and after, and cancels if any number differs.</li>
          </ul>
          <ApplyButton />
        </section>
      )}
    </div>
  );
}
