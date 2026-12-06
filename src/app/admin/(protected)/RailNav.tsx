"use client";

import Link from "next/link";
import Blob from "./components/Blob";
import { SidebarSimple } from "@phosphor-icons/react";
import { usePathname } from "next/navigation";
import { NAV_GROUPS, NAV_ITEMS, activeGroupId, canSeeItem, hrefFor, inDemo, isItemActive } from "./nav-config";
import type { AccessLevel } from "@/lib/admin/permissions";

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
  const demo = inDemo(pathname);
  const items = NAV_ITEMS.filter((i) => i.group === group && canSeeItem(access, i.permission));
  // Only the section picked in the top bar shows in the sidebar.
  const sections = NAV_GROUPS.filter((g) => g.id === group)
    .map((g) => ({ ...g, items }))
    .filter((g) => g.items.length > 0);
  if (items.length === 0) return null;

  return (
    <>
      {/* Desktop sidebar: the pages of the current top-bar section. Slim icons or open with labels. */}
      <Blob
        as="nav"
        axis="y"
        activeKey={`${sections.flatMap((x) => x.items).find((i) => isItemActive(i, pathname))?.href ?? ""}|${expanded}`}
        aria-label="Section pages"
        className={`fixed start-4 top-24 z-20 hidden max-h-[calc(100dvh-7rem)] flex-col gap-1 rounded-[28px] border border-white/50 bg-white/35 p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_10px_40px_rgba(27,52,69,0.18)] backdrop-blur-2xl backdrop-saturate-150 transition-[width] duration-200 md:flex print:hidden dark:border-white/15 dark:bg-[#0a1420]/70 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_10px_40px_rgba(0,0,0,0.6)] ${
          expanded ? "w-64 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" : "w-[56px]"
        }`}
      >
        <button
          type="button"
          onClick={onToggleExpanded}
          aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"}
          aria-expanded={expanded}
          title={expanded ? "Collapse sidebar" : "Expand sidebar"}
          className={`flex h-10 shrink-0 cursor-pointer items-center rounded-full text-[#2A4A61] transition-colors hover:bg-white/50 hover:text-[#1B3445] dark:text-[#ADBFD0] dark:hover:bg-white/10 dark:hover:text-white ${
            expanded ? "gap-3 px-3" : "w-10 justify-center"
          }`}
        >
          <SidebarSimple size={19} className={expanded ? "" : "rtl:-scale-x-100"} />
          {expanded && <span className="text-xs font-semibold tracking-wider uppercase">Menu</span>}
        </button>
        {sections.map((sec) => (
          <div key={sec.id} className="flex shrink-0 flex-col gap-0.5">
            {expanded ? (
              <p className="mt-2 px-3 text-[10px] font-semibold tracking-wider text-[#2A4A61]/70 uppercase dark:text-[#ADBFD0]/60">
                {sec.label}
              </p>
            ) : (
              <div className="mx-2 my-1 h-px bg-[#1B3445]/15 dark:bg-white/10" />
            )}
            {sec.items.map((item) => {
              const active = isItemActive(item, pathname);
              const Icon = item.icon;
              const count = demo ? 0 : badgeCounts[item.href];
              return (
                <Link
                  key={item.href}
                  href={hrefFor(item, demo)}
                  aria-label={item.label}
                  aria-current={active ? "page" : undefined}
                  data-blob-active={active ? "true" : undefined}
                  className={`group relative z-10 flex items-center rounded-full transition-colors ${
                    expanded ? "h-9 gap-3 px-3" : "h-9 w-9 justify-center"
                  } ${
                    active
                      ? "text-white dark:text-[#0B1620]"
                      : "text-[#2A4A61] hover:bg-white/50 hover:text-[#1B3445] dark:text-[#ADBFD0] dark:hover:bg-white/10 dark:hover:text-white"
                  }`}
                >
                  <Icon size={19} aria-hidden="true" />
                  {expanded && <span className="min-w-0 flex-1 truncate text-sm font-medium">{item.label}</span>}
                  {expanded && item.tag && (
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${active ? "bg-white/20 text-white dark:bg-[#0B1620]/15 dark:text-[#0B1620]" : "bg-red-500/10 text-red-600 dark:bg-red-400/15 dark:text-red-300"}`}>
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
                    <span className="pointer-events-none absolute start-full z-10 ms-3 flex items-center gap-2 whitespace-nowrap rounded-full bg-[#1B3445] px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 dark:bg-[#8FC7EF] dark:text-[#0B1620]">
                      {item.label}
                      {item.tag && (
                        <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[9px] font-bold text-white">{item.tag}</span>
                      )}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </Blob>

      {/* Phone bottom bar */}
      <nav
        aria-label="Pages"
        className="fixed inset-x-3 bottom-3 z-30 flex items-center justify-around rounded-full border border-white/50 bg-white/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_10px_40px_rgba(27,52,69,0.18)] backdrop-blur-2xl backdrop-saturate-150 dark:border-white/15 dark:bg-white/[0.07] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_10px_40px_rgba(0,0,0,0.5)] px-2 py-1.5 md:hidden print:hidden"
      >
        {items.map((item) => {
          const active = isItemActive(item, pathname);
          const Icon = item.icon;
          const count = demo ? 0 : badgeCounts[item.href];
          return (
            <Link
              key={item.href}
              href={hrefFor(item, demo)}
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
