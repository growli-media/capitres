"use client";

import { useState, useTransition } from "react";
import { applyTrackingUpdate } from "./actions";

export default function ApplyButton() {
  const [pending, start] = useTransition();
  const [res, setRes] = useState<{ ok: boolean; message: string } | null>(null);
  return (
    <div className="space-y-3">
      <button
        type="button"
        disabled={pending}
        onClick={() => start(async () => setRes(await applyTrackingUpdate()))}
        className="h-10 cursor-pointer rounded-full bg-[#1B3445] px-5 text-sm font-semibold text-white disabled:opacity-50 dark:bg-[#8FC7EF] dark:text-[#0B1620]"
      >
        {pending ? "Applying…" : "Apply the tracking update"}
      </button>
      {res && <p className={`text-sm ${res.ok ? "text-emerald-600 dark:text-emerald-300" : "text-red-600 dark:text-red-300"}`}>{res.message}</p>}
    </div>
  );
}
