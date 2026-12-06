"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS, activeGroupId, canSeeItem, isItemActive } from "./nav-config";
import type { AccessLevel } from "@/lib/admin/permissions";

/** Slim icon rail with only the current category's pages. Desktop: a
 * floating column on the left with hover labels. Phones: a bottom tab bar. */
export default function RailNav({
  badgeCounts,
  access,
}: {
  badgeCounts: Partial<Record<string, number>>;
  access: AccessLevel;
}) {
  const pathname = usePathname();
  const group = activeGroupId(pathname);
  const items = NAV_ITEMS.filter((i) => i.group === group && canSeeItem(access, i.permission));
  if (items.length === 0) return null;

  return (
    <>
      {/* Desktop rail */}
      <nav
        aria-label="Pages"
        className="fixed start-4 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-2 rounded-full border border-white/50 bg-white/80 p-2 shadow-[0_8px_30px_rgba(0,0,0,0.08)] backdrop-blur-xl md:flex print:hidden dark:border-white/10 dark:bg-[#111111]/80 dark:shadow-[0_8px_30px_rgba(0,0,0,0.5)]"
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
              className={`group relative flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
                active
                  ? "bg-[#0B0A09] text-white dark:bg-[#F5F4F6] dark:text-[#0B0A09]"
                  : "text-[#5C5A5F] hover:bg-[#0B0A09]/[0.07] hover:text-[#0B0A09] dark:text-[#ADABB1] dark:hover:bg-white/10 dark:hover:text-white"
              }`}
            >
              <Icon size={20} aria-hidden="true" />
              {!!count && (
                <span className="absolute -end-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                  {count}
                </span>
              )}
              <span className="pointer-events-none absolute start-full ms-3 flex items-center gap-2 whitespace-nowrap rounded-full bg-[#0B0A09] px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 dark:bg-[#F5F4F6] dark:text-[#0B0A09]">
                {item.label}
                {item.tag && (
                  <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[9px] font-bold text-white">{item.tag}</span>
                )}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Phone bottom bar */}
      <nav
        aria-label="Pages"
        className="fixed inset-x-3 bottom-3 z-30 flex items-center justify-around rounded-full border border-white/50 bg-white/90 px-2 py-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.12)] backdrop-blur-xl md:hidden print:hidden dark:border-white/10 dark:bg-[#111111]/90"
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
                  ? "bg-[#0B0A09] text-white dark:bg-[#F5F4F6] dark:text-[#0B0A09]"
                  : "text-[#5C5A5F] dark:text-[#ADABB1]"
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
