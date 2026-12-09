"use client";

import { useState, useTransition } from "react";
import { Plus } from "@phosphor-icons/react";
import { createDropProduct } from "./actions";

/** One-click add of the Iraq '90 V2 jacket as a hidden, pre-order-only product. */
export default function AddDropProduct() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={pending}
        onClick={() => start(async () => { const r = await createDropProduct(); setMsg(r.message); })}
        className="flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-[#1B3445] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#2A4A61] disabled:opacity-60 dark:bg-[#8FC7EF] dark:text-[#0B1620]"
      >
        <Plus size={16} /> {pending ? "Adding…" : "Add the jacket (hidden)"}
      </button>
      {msg && <span className="text-sm text-slate-600 dark:text-slate-300">{msg}</span>}
    </div>
  );
}
