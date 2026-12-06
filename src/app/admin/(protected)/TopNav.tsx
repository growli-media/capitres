"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Eye, EyeSlash, MagnifyingGlass, Question, SignOut } from "@phosphor-icons/react";
import { logout } from "../logout-action";
import { OPEN_COMMAND_PALETTE_EVENT } from "./components/CommandPalette";
import NotificationBell from "./components/NotificationBell";
import SupportPanel from "./components/SupportPanel";
import ThemeToggle from "./ThemeToggle";
import { NAV_GROUPS, NAV_ITEMS, activeGroupId, canSeeItem, navIconButton } from "./nav-config";
import type { AccessLevel } from "@/lib/admin/permissions";

/** Floating top bar: logo, the category pills (the active one is ink), and
 * the everyday tools on the right. Each pill goes to the first page the
 * member can see in that category; the side rail then lists that
 * category's pages. */
export default function TopNav({
  badgeCounts,
  access,
  dark,
  onToggleDark,
  hideAmounts,
  onToggleHideAmounts,
}: {
  badgeCounts: Partial<Record<string, number>>;
  access: AccessLevel;
  dark: boolean;
  onToggleDark: () => void;
  hideAmounts: boolean;
  onToggleHideAmounts: () => void;
}) {
  const pathname = usePathname();
  const current = activeGroupId(pathname);
  const [supportOpen, setSupportOpen] = useState(false);

  const groups = NAV_GROUPS.map((g) => {
    const items = NAV_ITEMS.filter((i) => i.group === g.id && canSeeItem(access, i.permission));
    const todo = items.reduce((n, i) => n + (badgeCounts[i.href] ?? 0), 0);
    return { ...g, first: items[0], todo };
  }).filter((g) => g.first);

  return (
    <header className="fixed inset-x-3 top-3 z-30 print:hidden md:inset-x-4 md:top-4">
      <div className="flex items-center gap-2 rounded-full border border-white/50 bg-white/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_10px_40px_rgba(27,52,69,0.18)] backdrop-blur-2xl backdrop-saturate-150 dark:border-white/15 dark:bg-white/[0.07] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_10px_40px_rgba(0,0,0,0.5)] px-2.5 py-2 md:gap-3 md:px-3">
        <Link href="/admin" className="flex shrink-0 items-center ps-2 pe-1" aria-label="Capitres admin home">
          <Image src="/brand/logo-black.svg" alt="Capitres" width={867} height={99} priority className="h-3.5 w-auto dark:hidden" />
          <Image src="/brand/logo-white.svg" alt="Capitres" width={867} height={99} priority className="hidden h-3.5 w-auto dark:block" />
        </Link>

        <nav aria-label="Sections" className="hidden min-w-0 flex-1 items-center justify-center gap-1.5 md:flex">
          {groups.map((g) => {
            const active = g.id === current;
            return (
              <Link
                key={g.id}
                href={g.first!.href}
                aria-current={active ? "page" : undefined}
                className={`flex h-9 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#1B3445] text-white shadow-[0_6px_16px_-6px_rgba(27,52,69,0.7)] dark:bg-[#8FC7EF] dark:text-[#0B1620]"
                    : "text-[#2A4A61] hover:bg-white/50 hover:text-[#1B3445] dark:text-[#ADABB1] dark:hover:bg-white/10 dark:hover:text-white"
                }`}
              >
                {g.label}
                {g.todo > 0 && (
                  <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                    {g.todo}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
        <div className="flex-1 md:hidden" />

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent(OPEN_COMMAND_PALETTE_EVENT))}
            aria-label="Search (Ctrl+K)"
            title="Search (Ctrl+K)"
            className={`${navIconButton} h-9 w-9`}
          >
            <MagnifyingGlass size={16} />
          </button>
          <NotificationBell className={`${navIconButton} h-9 w-9`} />
          <button
            type="button"
            onClick={onToggleHideAmounts}
            aria-pressed={hideAmounts}
            aria-label={hideAmounts ? "Show amounts" : "Hide amounts"}
            title={hideAmounts ? "Show amounts" : "Hide amounts"}
            className={`${navIconButton} h-9 w-9`}
          >
            {hideAmounts ? <EyeSlash size={16} /> : <Eye size={16} />}
          </button>
          <ThemeToggle dark={dark} onToggle={onToggleDark} className={`${navIconButton} h-9 w-9`} />
          <button
            type="button"
            onClick={() => setSupportOpen(true)}
            aria-label="Support"
            title="Support"
            className={`${navIconButton} hidden h-9 w-9 sm:flex`}
          >
            <Question size={16} />
          </button>
          <form action={logout}>
            <button type="submit" aria-label="Log out" title="Log out" className={`${navIconButton} h-9 w-9`}>
              <SignOut size={16} />
            </button>
          </form>
        </div>
      </div>

      {/* Phones: the categories scroll sideways under the bar. */}
      <nav aria-label="Sections" className="mt-2 flex gap-1.5 overflow-x-auto pb-1 md:hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {groups.map((g) => {
          const active = g.id === current;
          return (
            <Link
              key={g.id}
              href={g.first!.href}
              aria-current={active ? "page" : undefined}
              className={`flex h-9 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium backdrop-blur-xl ${
                active
                  ? "border-[#1B3445] bg-[#1B3445] text-white dark:border-[#8FC7EF] dark:bg-[#8FC7EF] dark:text-[#0B1620]"
                  : "border-white/50 bg-white/40 text-[#2A4A61] dark:border-white/15 dark:bg-white/10 dark:text-[#ADABB1]"
              }`}
            >
              {g.label}
              {g.todo > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                  {g.todo}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <SupportPanel open={supportOpen} onOpenChange={setSupportOpen} hideTrigger />
    </header>
  );
}
