import type { ReactNode } from "react";
import { glassTone } from "../../glass";

export function DevHeader({ title, intro }: { title: string; intro: string }) {
  return (
    <header className="mb-6">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">{title}</h1>
        <span className="rounded-full bg-[#1B3445] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase dark:bg-[#8FC7EF] dark:text-[#0B1620]">Developer only</span>
      </div>
      <p className="mt-1 max-w-3xl text-sm text-slate-500 dark:text-slate-400">{intro}</p>
    </header>
  );
}

export function Chip({ tone = "neutral", children }: { tone?: keyof typeof glassTone; children: ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${glassTone[tone]}`}>{children}</span>;
}

export const ago = (iso: string | Date | null | undefined) => {
  if (!iso) return "—";
  const t = new Date(iso).getTime();
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d < 60 ? `${d} days ago` : new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};
