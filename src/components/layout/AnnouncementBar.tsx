"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { countdownEndMs, pageGroup, type Announcement } from "@/lib/announcement/shared";

type Lang = "en" | "ar" | "ku";
const UNITS: Record<Lang, [string, string, string, string]> = { en: ["d", "h", "m", "s"], ar: ["ي", "س", "د", "ث"], ku: ["ڕ", "ک", "خ", "چ"] };
const pad = (n: number) => String(n).padStart(2, "0");

/** The bar at the very top of the page (above the header, scrolls away with the page). What it says, its colours,
 * where it links, which pages it shows on and its Baghdad-time countdown all come from the dashboard. */
export default function AnnouncementBar({ a, href, preview }: { a: Announcement; href: string | null; preview?: { lang: Lang } }) {
  const path = usePathname() ?? "";
  const lang = (preview?.lang ?? (path.match(/^\/(en|ar|ku)(?=\/|$)/)?.[1]) ?? "en") as Lang;
  const end = countdownEndMs(a);
  // Null until mounted, so the server and the first browser render match.
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    if (end === null) return;
    const tick = () => setLeft(Math.max(0, end - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [end]);

  if (!preview && (!a.enabled || !a.pages[pageGroup(path)])) return null;
  if (end !== null && left === 0) return null; // the countdown has finished: the bar goes away by itself
  if (!a.text[lang] && !a.accent[lang]) return null;

  const total = left === null ? null : Math.floor(left / 1000);
  const parts = total === null ? null : [Math.floor(total / 86400), Math.floor((total % 86400) / 3600), Math.floor((total % 3600) / 60), total % 60];
  const u = UNITS[lang];

  const body = (
    <span className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
      <span>
        {a.text[lang]}
        {a.accent[lang] && <span className="ms-2 font-black" style={{ color: a.accentColor }}>{a.accent[lang]}</span>}
      </span>
      {end !== null && (
        <span dir="ltr" className="inline-flex items-center gap-1.5 leading-[1.35] tracking-normal" style={{ fontFamily: "var(--font-schrifted), system-ui, sans-serif" }} aria-live="off">
          {(parts ?? [0, 0, 0, 0]).map((v, i) => (
            <span key={i} className="inline-flex items-baseline gap-0.5" style={{ opacity: parts ? 1 : 0.35 }}>
              <span className="font-black">{i === 0 ? v : pad(v)}</span>
              <span className="text-[9px] font-semibold uppercase opacity-70">{u[i]}</span>
            </span>
          ))}
        </span>
      )}
    </span>
  );

  const cls = "block w-full px-4 py-2.5 text-center text-[11px] font-semibold uppercase leading-snug tracking-[0.12em] md:text-xs";
  const style = { background: a.bg, color: a.color };
  if (preview) return <div className={cls} style={style}>{body}</div>;
  if (!href) return <div className={cls} style={style} role="region" aria-label="Announcement">{body}</div>;
  if (href.startsWith("/")) return <Link href={href} className={`${cls} cursor-pointer`} style={style}>{body}</Link>;
  return <a href={href} className={`${cls} cursor-pointer`} style={style} rel="noopener">{body}</a>;
}
