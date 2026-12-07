"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Eye, EyeSlash, MagnifyingGlass, Question, SignOut, Sparkle } from "@phosphor-icons/react";
import { logout } from "../logout-action";
import Blob from "./components/Blob";
import { OPEN_COMMAND_PALETTE_EVENT } from "./components/CommandPalette";
import NotificationBell from "./components/NotificationBell";
import SupportPanel from "./components/SupportPanel";
import ThemeToggle from "./ThemeToggle";
import { NAV_GROUPS, NAV_ITEMS, activeGroupId, canSeeItem, hrefFor, inDemo, navIconButton } from "./nav-config";
import type { AccessLevel } from "@/lib/admin/permissions";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "A";

const menuRow =
  "flex h-10 w-full cursor-pointer items-center gap-3 rounded-full px-3 text-sm font-medium text-[#2A4A61] transition-colors hover:bg-white/60 hover:text-[#1B3445] dark:text-[#ADBFD0] dark:hover:bg-white/10 dark:hover:text-white";

/** Minimal top bar: logo on the left, the category pills in a small centred pill (a sliding bubble marks the
 * open one), and only the signed-in person's avatar on the right. The avatar opens a menu with everything else
 * (search, activity, hide amounts, light/dark, support, log out). */
export default function TopNav({
  badgeCounts,
  access,
  profile,
  dark,
  onToggleDark,
  hideAmounts,
  onToggleHideAmounts,
}: {
  badgeCounts: Partial<Record<string, number>>;
  access: AccessLevel;
  profile: { name: string; email: string | null; role: string | null };
  dark: boolean;
  onToggleDark: () => void;
  hideAmounts: boolean;
  onToggleHideAmounts: () => void;
}) {
  const pathname = usePathname();
  const current = activeGroupId(pathname);
  const demo = inDemo(pathname);
  const [supportOpen, setSupportOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const mobileNav = useRef<HTMLDivElement>(null);

  // Phones: keep the open section centred in the scrolling strip.
  useEffect(() => {
    const strip = mobileNav.current?.querySelector<HTMLElement>("nav");
    const tab = strip?.querySelector<HTMLElement>('[data-blob-active="true"]');
    if (strip && tab) strip.scrollTo({ left: tab.offsetLeft - (strip.clientWidth - tab.clientWidth) / 2, behavior: "smooth" });
  }, [current]);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const groups = NAV_GROUPS.map((g) => {
    const items = NAV_ITEMS.filter((i) => i.group === g.id && canSeeItem(access, i.permission));
    const todo = demo ? 0 : items.reduce((n, i) => n + (badgeCounts[i.href] ?? 0), 0);
    return { ...g, first: items[0], todo };
  }).filter((g) => g.first);

  const glass =
    "border border-white/50 bg-white/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_10px_40px_rgba(27,52,69,0.18)] backdrop-blur-2xl backdrop-saturate-150 dark:border-white/15 dark:bg-[#0a1420]/70 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_10px_40px_rgba(0,0,0,0.6)]";

  const tabs = () =>
    groups.map((g) => {
      const active = g.id === current;
      return (
        <Link
          key={g.id}
          href={hrefFor(g.first!, demo)}
          aria-current={active ? "page" : undefined}
          data-blob-active={active ? "true" : undefined}
          className={`relative z-10 flex h-9 shrink-0 snap-center items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors md:gap-2 md:px-4 md:text-sm ${
            active
              ? "text-white dark:text-[#0B1620]"
              : "text-[#2A4A61] hover:text-[#1B3445] dark:text-[#ADBFD0] dark:hover:text-white"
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
    });

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 px-3 pt-3 print:hidden max-md:pointer-events-auto max-md:border-b max-md:border-white/40 max-md:bg-white/60 max-md:pb-2.5 max-md:shadow-[0_8px_30px_rgba(27,52,69,0.12)] max-md:backdrop-blur-2xl max-md:backdrop-saturate-150 dark:max-md:border-white/10 dark:max-md:bg-[#0a1420]/85 dark:max-md:shadow-[0_8px_30px_rgba(0,0,0,0.45)] md:top-4 md:px-4 md:pt-0">
      {/* Desktop: content fades out and blurs under the floating bar, so nothing shows through behind it. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-4 -z-10 hidden h-32 bg-gradient-to-b from-[#e6edf4] via-[#e6edf4]/95 to-transparent backdrop-blur-md [mask-image:linear-gradient(to_bottom,black_70%,transparent)] md:block dark:from-[#04090f] dark:via-[#04090f]/95" />
      <div className="relative flex items-center justify-between">
        <Link
          href="/admin"
          aria-label="Capitres admin home"
          className="pointer-events-auto flex h-11 items-center ps-2"
        >
          <Image src="/brand/logo-black.svg" alt="Capitres" width={867} height={99} priority className="h-3.5 w-auto dark:hidden" />
          <Image src="/brand/logo-white.svg" alt="Capitres" width={867} height={99} priority className="hidden h-3.5 w-auto dark:block" />
        </Link>

        {/* Centred category pill (desktop). */}
        <Blob
          as="nav"
          axis="x"
          activeKey={current}
          aria-label="Sections"
          className={`pointer-events-auto absolute start-1/2 top-0 hidden -translate-x-1/2 items-center gap-1 rounded-full p-1.5 rtl:translate-x-1/2 md:flex ${glass}`}
        >
          {tabs()}
        </Blob>

        <div ref={menuRef} className="pointer-events-auto relative z-50">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Account menu"
            aria-expanded={menuOpen}
            className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-sm font-bold text-white ring-2 ring-white/60 transition-transform hover:scale-105 dark:ring-white/20 bg-gradient-to-br from-[#2A4A61] to-[#1B3445] dark:from-[#5A7387] dark:to-[#2A4A61]`}
          >
            {initials(profile.name)}
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute end-0 top-14 z-50 w-[min(18rem,calc(100vw-1.5rem))] rounded-[28px] border border-[#1B3445]/10 bg-white p-2 shadow-[0_20px_60px_rgba(27,52,69,0.3)] md:w-72 dark:border-white/15 dark:bg-[#0c1824] dark:shadow-[0_20px_60px_rgba(0,0,0,0.7)]"
            >
              <div className="flex items-center gap-3 px-3 py-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2A4A61] to-[#1B3445] text-sm font-bold text-white dark:from-[#5A7387] dark:to-[#2A4A61]">
                  {initials(profile.name)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#1B3445] dark:text-white">{profile.name}</p>
                  <p className="truncate text-xs text-[#5A7387] dark:text-[#ADBFD0]/80">
                    {profile.role ?? profile.email ?? "Signed in"}
                  </p>
                </div>
              </div>
              <div className="mx-2 h-px bg-[#1B3445]/10 dark:bg-white/10" />
              <div className="flex items-center justify-between gap-1 px-2 py-2">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    window.dispatchEvent(new CustomEvent(OPEN_COMMAND_PALETTE_EVENT));
                  }}
                  aria-label="Search (Ctrl+K)"
                  title="Search (Ctrl+K)"
                  className={`${navIconButton} h-10 w-10`}
                >
                  <MagnifyingGlass size={16} />
                </button>
                <NotificationBell className={`${navIconButton} h-10 w-10`} />
                <button
                  type="button"
                  onClick={onToggleHideAmounts}
                  aria-pressed={hideAmounts}
                  aria-label={hideAmounts ? "Show amounts" : "Hide amounts"}
                  title={hideAmounts ? "Show amounts" : "Hide amounts"}
                  className={`${navIconButton} h-10 w-10`}
                >
                  {hideAmounts ? <EyeSlash size={16} /> : <Eye size={16} />}
                </button>
                <ThemeToggle dark={dark} onToggle={onToggleDark} className={`${navIconButton} h-10 w-10`} />
              </div>
              <div className="mx-2 h-px bg-[#1B3445]/10 dark:bg-white/10" />
              <div className="p-1">
                <button
                  type="button"
                  className={menuRow}
                  onClick={() => {
                    setMenuOpen(false);
                    setSupportOpen(true);
                  }}
                >
                  <Question size={18} /> Support
                </button>
                <Link href={demo ? "/admin" : "/admin/demo"} className={menuRow} onClick={() => setMenuOpen(false)}>
                  <span className="flex h-[18px] w-[18px] items-center justify-center"><Sparkle size={17} /></span>
                  {demo ? "Exit demo mode" : "See it with sample data"}
                </Link>
                <Link href="/admin/team" className={menuRow} onClick={() => setMenuOpen(false)}>
                  <span className="flex h-[18px] w-[18px] items-center justify-center text-[11px] font-bold">
                    {initials(profile.name)[0]}
                  </span>
                  My profile
                </Link>
                <form action={logout}>
                  <button type="submit" className={menuRow}>
                    <SignOut size={18} /> Log out
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Phones: one full-width strip of categories, always scrolled so the open one is centred. */}
      <div ref={mobileNav} className="pointer-events-auto mt-2 md:hidden">
        <Blob
          as="nav"
          axis="x"
          activeKey={`m-${current}`}
          aria-label="Sections"
          className="relative flex w-full snap-x items-center gap-0.5 overflow-x-auto rounded-full border border-white/50 bg-[#1B3445]/[0.07] p-1 [scrollbar-width:none] dark:border-white/10 dark:bg-white/[0.06] [&::-webkit-scrollbar]:hidden"
        >
          {tabs()}
        </Blob>
      </div>

      <SupportPanel open={supportOpen} onOpenChange={setSupportOpen} hideTrigger />
    </header>
  );
}
