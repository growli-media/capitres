"use client";

import { useTransition } from "react";
import { toggleDiscountAction } from "./actions";

/** On/off switch for one discount: takes effect at checkout right away. */
export default function DiscountSwitch({ id, enabled }: { id: string; enabled: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      aria-label={enabled ? "Switch off" : "Switch on"}
      disabled={pending}
      onClick={() => start(() => toggleDiscountAction(id, !enabled))}
      className={`relative h-7 w-12 cursor-pointer rounded-full transition-colors disabled:opacity-60 ${enabled ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600"}`}
    >
      <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${enabled ? "start-[1.45rem]" : "start-0.5"}`} />
    </button>
  );
}
