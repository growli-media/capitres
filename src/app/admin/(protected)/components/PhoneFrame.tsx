import type { ReactNode } from "react";

/** A phone for live previews: titanium frame, side buttons, Dynamic Island, status bar (time, signal, Wi-Fi,
 * battery %) and a home indicator. The screen scrolls like a real one; the status bar takes the page's own
 * top colour (`barBg`) so it blends in, and its icons switch between light and dark with `tone`. */
export default function PhoneFrame({
  children,
  barBg = "#000",
  tone = "light",
  height = 800,
  battery = 87,
  rtl = false,
}: {
  children: ReactNode;
  barBg?: string;
  tone?: "light" | "dark";
  height?: number;
  battery?: number;
  rtl?: boolean;
}) {
  const ink = tone === "light" ? "#fff" : "#0a0a0a";
  return (
    <div className="relative mx-auto w-[404px] max-w-full" dir="ltr">
      {/* side buttons */}
      <span className="absolute -start-[3px] top-[108px] h-7 w-[3px] rounded-s bg-[#2a2f35]" />
      <span className="absolute -start-[3px] top-[160px] h-12 w-[3px] rounded-s bg-[#2a2f35]" />
      <span className="absolute -start-[3px] top-[220px] h-12 w-[3px] rounded-s bg-[#2a2f35]" />
      <span className="absolute -end-[3px] top-[180px] h-20 w-[3px] rounded-e bg-[#2a2f35]" />
      <div className="rounded-[3.1rem] bg-gradient-to-b from-[#4a5159] via-[#1c2026] to-[#3a4048] p-[3px] shadow-[0_40px_80px_-24px_rgba(0,0,0,0.75)]">
        <div className="rounded-[2.95rem] bg-black p-[9px]">
          <div className="relative overflow-hidden rounded-[2.35rem] bg-black" style={{ height }}>
            {/* scrolling screen */}
            <div dir={rtl ? "rtl" : "ltr"} className="absolute inset-0 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <div className="sticky top-0 z-40 h-[50px] w-full" style={{ background: barBg }} />
              <div className="-mt-[50px]">
                <div className="h-[50px]" />
                {children}
              </div>
            </div>
            {/* status bar (does not intercept touches) */}
            <div className="pointer-events-none absolute inset-x-0 top-0 z-50 flex h-[50px] items-center justify-between px-7 pt-1" style={{ color: ink }}>
              <span className="w-16 shrink-0 text-[15px] font-semibold tracking-tight tabular-nums">9:41</span>
              <span className="absolute start-1/2 top-[11px] h-[30px] w-[104px] -translate-x-1/2 rounded-full bg-black" />
              <span className="flex min-w-16 shrink-0 items-center justify-end gap-1.5">
                <svg className="shrink-0" width="17" height="11" viewBox="0 0 17 11" fill="currentColor" aria-hidden="true"><rect x="0" y="7" width="3" height="4" rx="1" /><rect x="4.5" y="5" width="3" height="6" rx="1" /><rect x="9" y="2.5" width="3" height="8.5" rx="1" /><rect x="13.5" y="0" width="3" height="11" rx="1" /></svg>
                <svg className="shrink-0" width="15" height="11" viewBox="0 0 15 11" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="M1 4a9 9 0 0 1 13 0" /><path d="M3.4 6.5a5.6 5.6 0 0 1 8.2 0" /><circle cx="7.5" cy="9.3" r="1" fill="currentColor" stroke="none" /></svg>
                <span className="flex items-center gap-[3px]">
                  <span className="relative block h-[11px] w-[22px] shrink-0 rounded-[3.5px] border border-current/45">
                    <span className="absolute inset-[1.5px] rounded-[2px] bg-current" style={{ width: `${Math.round((battery / 100) * 17)}px` }} />
                  </span>
                  <span className="text-[10px] font-semibold tabular-nums">{battery}%</span>
                </span>
              </span>
            </div>
            {/* home indicator */}
            <span className="pointer-events-none absolute bottom-1.5 start-1/2 z-50 h-[5px] w-[130px] -translate-x-1/2 rounded-full" style={{ background: ink, opacity: 0.85 }} />
          </div>
        </div>
      </div>
    </div>
  );
}
