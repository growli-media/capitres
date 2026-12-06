"use client";

import Link from "next/link";
import { SidebarSimple } from "@phosphor-icons/react";
import { usePathname } from "next/navigation";
import { NAV_GROUPS, NAV_ITEMS, activeGroupId, canSeeItem, isItemActive } from "./nav-config";
import type { AccessLevel } from "@/lib/admin/permissions";

const GROUP_LABEL = Object.fromEntries(NAV_GROUPS.map((g) => [g.id, g.label])) as Record<string, string>;

/** Slim icon rail with only the current category's pages. Desktop: a
 * floating column on the left with hover labels. Phones: a bottom tab bar. */
export default function RailNav({
  badgeCounts,
  access,
  expanded,
  onToggleExpanded,
}: {
  badgeCounts: Partial<Record<string, number>>;
  access: AccessLevel;
  expanded: boolean;
  onToggleExpanded: () => void;
}) {
  const pathname = usePathname();
  const group = activeGroupId(pathname);
  const items = NAV_ITEMS.filter((i) => i.group === group && canSeeItem(access, i.permission));
  if (items.length === 0) return null;

  return (
    <>
      {/* Desktop sidebar: slim icons by default, opens into a normal
          labelled sidebar. */}
      <nav
        aria-label="Pages"
        className={`fixed start-4 top-24 z-20 hidden max-h-[calc(100dvh-7rem)] flex-col gap-2 rounded-[28px] border p-2 border-white/50 bg-white/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_10px_40px_rgba(27,52,69,0.18)] backdrop-blur-2xl backdrop-saturate-150 dark:border-white/15 dark:bg-white/[0.07] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_10px_40px_rgba(0,0,0,0.5)] transition-[width] duration-200 md:flex print:hidden  ${
          expanded ? "w-60" : "w-[60px]"
        }`}
      >
        <button
          type="button"
          onClick={onToggleExpanded}
          aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"}
          aria-expanded={expanded}
          title={expanded ? "Collapse sidebar" : "Expand sidebar"}
          className={`flex h-11 cursor-pointer items-center rounded-full text-[#2A4A61] transition-colors hover:bg-white/50 hover:text-[#1B3445] dark:text-[#ADABB1] dark:hover:bg-white/10 dark:hover:text-white ${
            expanded ? "gap-3 px-3.5" : "w-11 justify-center"
          }`}
        >
          <SidebarSimple size={20} className={expanded ? "" : "rtl:-scale-x-100"} />
          {expanded && <span className="text-xs font-semibold tracking-wider uppercase">{GROUP_LABEL[group]}</span>}
        </button>
        {items.map((item) => {
          const active = isItemActive(item, pathname);
          const Icon = item.icon;
          const count = badgeCounts[item.href];
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
              className={`group relative flex h-11 items-center rounded-full transition-colors ${
                expanded ? "gap-3 px-3.5" : "w-11 justify-center"
              } ${
                active
                  ? "bg-[#1B3445] text-white shadow-[0_6px_16px_-6px_rgba(27,52,69,0.7)] dark:bg-[#8FC7EF] dark:text-[#0B1620]"
                  : "text-[#2A4A61] hover:bg-white/50 hover:text-[#1B3445] dark:text-[#ADABB1] dark:hover:bg-white/10 dark:hover:text-white"
              }`}
            >
              <Icon size={20} aria-hidden="true" />
              {expanded && <span className="min-w-0 flex-1 truncate text-sm font-medium">{item.label}</span>}
              {expanded && item.tag && (
                <span className="rounded-full bg-red-500/10 px-2 py-0.5 text-[10px] font-bold text-red-600 dark:bg-red-400/15 dark:text-red-300">
                  {item.tag}
                </span>
              )}
              {!!count && (
                <span
                  className={`flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ${
                    expanded ? "" : "absolute -end-0.5 -top-0.5"
                  }`}
                >
                  {count}
                </span>
              )}
              {!expanded && (
                <span className="pointer-events-none absolute start-full ms-3 flex items-center gap-2 whitespace-nowrap rounded-full bg-[#1B3445] px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 dark:bg-[#8FC7EF] dark:text-[#0B1620]">
                  {item.label}
                  {item.tag && (
                    <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[9px] font-bold text-white">{item.tag}</span>
                  )}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Phone bottom bar */}
      <nav
        aria-label="Pages"
        className="fixed inset-x-3 bottom-3 z-30 flex items-center justify-around rounded-full border border-white/50 bg-white/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_10px_40px_rgba(27,52,69,0.18)] backdrop-blur-2xl backdrop-saturate-150 dark:border-white/15 dark:bg-white/[0.07] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_10px_40px_rgba(0,0,0,0.5)] px-2 py-1.5 md:hidden print:hidden"
      >
        {items.map((item) => {
          const active = isItemActive(item, pathname);
          const Icon = item.icon;
          const count = badgeCounts[item.href];
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-full px-1 py-1.5 text-[10px] font-medium ${
                active
                  ? "bg-[#1B3445] text-white shadow-[0_6px_16px_-6px_rgba(27,52,69,0.7)] dark:bg-[#8FC7EF] dark:text-[#0B1620]"
                  : "text-[#2A4A61] dark:text-[#ADABB1]"
              }`}
            >
              <Icon size={18} aria-hidden="true" />
              <span className="max-w-full truncate">{item.label}</span>
              {!!count && (
                <span className="absolute end-1 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                  {count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
