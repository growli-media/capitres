"use client";

import { useActionState, useState } from "react";
import type { StoredDiscount } from "@/lib/discounts";
import { createDiscountAction, updateDiscountAction, deleteDiscountAction, type FormState } from "./actions";
import { useActionToast } from "../components/useActionToast";
import DiscountFlow, { flowParts } from "./DiscountFlow";
import { glassButtonPrimary, glassInput, glassTone } from "../../glass";

const input = `h-10 w-full px-3 ${glassInput}`;
const label = "mb-2 block text-sm font-semibold text-slate-900 dark:text-slate-100";
const hint = "mt-1.5 text-xs text-slate-400 dark:text-slate-500";
const dayOf = (iso: string | null) => (iso ? iso.slice(0, 10) : "");
const num = (v: string) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n > 0 ? n : null; };

export default function DiscountForm({ discount }: { discount?: StoredDiscount }) {
  const action = discount ? updateDiscountAction.bind(null, discount.id) : createDiscountAction;
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, {});
  useActionToast(pending, state.error, "Discount saved");
  const [region, setRegion] = useState<string>(discount?.region ?? "INTL");
  const [minQty, setMinQty] = useState(String(discount?.minQty ?? ""));
  const [minSubtotal, setMinSubtotal] = useState(String(discount?.minSubtotal ?? ""));
  const [pct, setPct] = useState(String(discount?.shippingPercent ?? 50));
  const [startsAt, setStartsAt] = useState(dayOf(discount?.startsAt ?? null));
  const [endsAt, setEndsAt] = useState(dayOf(discount?.endsAt ?? null));
  const [confirmDelete, setConfirmDelete] = useState(false);

  const parts = flowParts({
    region: region === "IQ" || region === "INTL" ? region : null,
    minQty: num(minQty),
    minSubtotal: num(minSubtotal),
    shippingPercent: Math.min(100, num(pct) ?? 0) || 1,
    startsAt: startsAt ? `${startsAt}T00:00:00.000Z` : null,
    endsAt: endsAt ? `${endsAt}T23:59:59.999Z` : null,
  });

  return (
    <form action={formAction} className="space-y-8">
      <div>
        <p className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">How this discount works (updates as you change the options below)</p>
        <DiscountFlow parts={parts} />
      </div>

      <div className="max-w-2xl space-y-6">
        <div>
          <label htmlFor="d-name" className={label}>Name <span className="font-normal text-slate-400">(only you see this)</span></label>
          <input id="d-name" name="name" required maxLength={100} defaultValue={discount?.name ?? ""} placeholder="e.g. New Year: half-price delivery abroad" className={input} />
        </div>

        <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <p className="mb-4 text-sm font-semibold text-slate-900 dark:text-slate-100"><span className="me-2 rounded-full bg-sky-100 px-2 py-0.5 text-xs text-sky-700 dark:bg-sky-500/20 dark:text-sky-200">1</span>Who gets it</p>
          <label htmlFor="d-region" className={label}>Delivery destination</label>
          <select id="d-region" name="region" value={region} onChange={(e) => setRegion(e.target.value)} className={`${input} cursor-pointer appearance-none`}>
            <option value="INTL">Outside Iraq</option>
            <option value="IQ">Inside Iraq</option>
            <option value="">Everywhere</option>
          </select>
        </div>

        <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <p className="mb-4 text-sm font-semibold text-slate-900 dark:text-slate-100"><span className="me-2 rounded-full bg-violet-100 px-2 py-0.5 text-xs text-violet-700 dark:bg-violet-500/20 dark:text-violet-200">2</span>What they need to buy (leave blank for no rule)</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="d-qty" className={label}>At least this many pieces</label>
              <input id="d-qty" name="minQty" type="number" min={1} step={1} value={minQty} onChange={(e) => setMinQty(e.target.value)} placeholder="No minimum" className={input} />
              <p className={hint}>Counts every piece in the cart: two of the same, two different products, or one product in two sizes all count as 2.</p>
            </div>
            <div>
              <label htmlFor="d-total" className={label}>At least this cart total — IQD</label>
              <input id="d-total" name="minSubtotal" type="number" min={1} step={1} value={minSubtotal} onChange={(e) => setMinSubtotal(e.target.value)} placeholder="No minimum" className={input} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <p className="mb-4 text-sm font-semibold text-slate-900 dark:text-slate-100"><span className="me-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200">3</span>What they get</p>
          <label htmlFor="d-pct" className={label}>Delivery discount % (100 = free delivery)</label>
          <input id="d-pct" name="shippingPercent" type="number" required min={1} max={100} step={1} value={pct} onChange={(e) => setPct(e.target.value)} className={input} />
          <p className={hint}>Taken off the delivery price the customer would pay. Outside Iraq that is the live delivery price for their country.</p>
        </div>

        <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <p className="mb-4 text-sm font-semibold text-slate-900 dark:text-slate-100"><span className="me-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-700 dark:bg-amber-500/20 dark:text-amber-200">4</span>When it is valid</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="d-start" className={label}>Starts</label>
              <input id="d-start" name="startsAt" type="date" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className={input} />
              <p className={hint}>Blank = starts right away.</p>
            </div>
            <div>
              <label htmlFor="d-end" className={label}>Last day</label>
              <input id="d-end" name="endsAt" type="date" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} className={input} />
              <p className={hint}>Valid through the end of this day. Blank = no end date.</p>
            </div>
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <input type="checkbox" name="enabled" defaultChecked={discount?.enabled ?? true} className="h-5 w-5 cursor-pointer" />
          Switched on (customers get it automatically)
        </label>

        <div aria-live="polite">
          {state.error && <p role="alert" className={`rounded-lg px-4 py-3 text-sm font-medium ${glassTone.danger}`}>{state.error}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-slate-200 pt-6 dark:border-slate-800">
          <button type="submit" disabled={pending} className={`flex h-11 cursor-pointer items-center px-6 text-sm font-semibold disabled:cursor-not-allowed ${glassButtonPrimary}`}>
            {pending ? "Saving…" : discount ? "Save changes" : "Create discount"}
          </button>
          {discount && (
            confirmDelete ? (
              <button type="button" onClick={() => void deleteDiscountAction(discount.id)} className="h-11 cursor-pointer px-4 text-sm font-semibold text-red-600 dark:text-red-400">Confirm delete</button>
            ) : (
              <button type="button" onClick={() => setConfirmDelete(true)} className="h-11 cursor-pointer px-4 text-sm text-red-600 dark:text-red-400">Delete</button>
            )
          )}
        </div>
      </div>
    </form>
  );
}
