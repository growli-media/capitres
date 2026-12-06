"use client";

import type { ReactNode } from "react";
import { Desktop, DeviceMobile } from "@phosphor-icons/react";

export type Device = "mobile" | "desktop";

/** Mobile / Desktop switch that sits above a preview. */
export function DeviceToggle({ value, onChange }: { value: Device; onChange: (d: Device) => void }) {
  const opts: { id: Device; label: string; icon: ReactNode }[] = [
    { id: "mobile", label: "Mobile", icon: <DeviceMobile size={15} /> },
    { id: "desktop", label: "Desktop", icon: <Desktop size={15} /> },
  ];
  return (
    <div className="mx-auto mb-3 flex w-fit items-center gap-0.5 rounded-full bg-white/40 p-0.5 dark:bg-white/10" role="group" aria-label="Preview device">
      {opts.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)} className={`flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors ${value === o.id ? "bg-[#1B3445] text-white dark:bg-[#8FC7EF] dark:text-[#0B1620]" : "text-slate-600 dark:text-slate-300"}`}>
          {o.icon}{o.label}
        </button>
      ))}
    </div>
  );
}

/** A browser window for the desktop view: traffic lights, address bar, scrolling page. */
export function BrowserFrame({ children, url, bg = "#fff", height = 680, rtl = false }: { children: ReactNode; url: string; bg?: string; height?: number; rtl?: boolean }) {
  return (
    <div className="mx-auto w-full max-w-[1180px] overflow-hidden rounded-xl border border-white/15 bg-[#1b2026] shadow-[0_40px_80px_-24px_rgba(0,0,0,0.7)]" dir="ltr">
      <div className="flex h-10 items-center gap-3 bg-gradient-to-b from-[#2b3139] to-[#20252c] px-3.5">
        <span className="flex gap-1.5"><i className="h-3 w-3 rounded-full bg-[#ff5f57]" /><i className="h-3 w-3 rounded-full bg-[#febc2e]" /><i className="h-3 w-3 rounded-full bg-[#28c840]" /></span>
        <span className="mx-auto flex h-6 w-full max-w-[460px] items-center justify-center truncate rounded-md bg-black/30 px-3 text-[11px] text-white/60">{url}</span>
        <span className="w-12" />
      </div>
      <div dir={rtl ? "rtl" : "ltr"} className="overflow-y-auto overscroll-contain" style={{ height, background: bg }}>
        {children}
      </div>
    </div>
  );
}
