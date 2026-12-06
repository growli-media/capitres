"use client";

import { useEffect, useState } from "react";
import TopNav from "./TopNav";
import RailNav from "./RailNav";
import CommandPalette from "./components/CommandPalette";
import NewOrderWatcher from "./components/NewOrderWatcher";
import type { AccessLevel } from "@/lib/admin/permissions";

const THEME_KEY = "capitres-admin-theme";
const SIDE_KEY = "capitres-admin-sidebar-open";
const HIDE_KEY = "capitres-admin-hide-amounts";

/**
 * Admin chrome: a floating, deeply-rounded sidebar inset from every edge
 * (not a flush edge-to-edge bar — position: fixed, not sticky-in-flow, so
 * it "hovers" independently of the content column), with no separate top
 * bar or floating buttons at all while it's showing — the sidebar-toggle
 * and theme-toggle controls live inside the sidebar/drawer itself (see
 * AdminNav's header + footer). The only floating buttons rendered here
 * are the two *reopen* handles, and only while there's nothing on screen
 * to click instead: a vertically-centered handle next to the sidebar's
 * position on desktop while it's collapsed, and a hamburger in the usual
 * mobile corner while the drawer is closed. Each disappears the instant
 * the sidebar/drawer it reopens is showing, replaced by that panel's own
 * in-header control — so on mobile the toggle never gets stuck hidden
 * under the drawer's backdrop the way a separate floating button would.
 *
 * Also owns dark-mode state for the whole (protected) tree. The class
 * lives on this root div (id="admin-shell"), never on <html> — see the
 * `@custom-variant dark` in globals.css — so it can never leak into the
 * public storefront. The inline script below is what avoids a flash of
 * the wrong theme: it runs synchronously as the server-rendered HTML is
 * parsed, before this component hydrates, reading the same localStorage
 * key `dark` below reads in its own effect. suppressHydrationWarning is
 * needed on this one element because the script may have already changed
 * its class attribute by the time React hydrates — that's expected, not
 * a real mismatch to warn about.
 */
export default function AdminShell({
  badgeCounts,
  access,
  profile,
  children,
}: {
  badgeCounts: Partial<Record<string, number>>;
  access: AccessLevel;
  profile: { name: string; email: string | null; role: string | null };
  children: React.ReactNode;
}) {
  const [dark, setDark] = useState(true);
  const [hideAmounts, setHideAmounts] = useState(false);
  const [sideOpen, setSideOpen] = useState(true);

  useEffect(() => {
    // Syncs React state to match localStorage (a client-only API) so later
    // toggles work — the inline script above already applied the class to
    // the DOM directly, so there's no visible flash from this running late.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDark(localStorage.getItem(THEME_KEY) !== "light");
    setHideAmounts(localStorage.getItem(HIDE_KEY) === "1");
    setSideOpen(localStorage.getItem(SIDE_KEY) !== "0");
  }, []);

  /** Blurs every money figure marked .amt (see globals.css) — for showing
   * the screen to someone without revealing revenue. Display-only. */
  function toggleHideAmounts() {
    setHideAmounts((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(HIDE_KEY, next ? "1" : "0");
      } catch {
        // Storage blocked — the switch just won't be remembered.
      }
      return next;
    });
  }

  function toggleSide() {
    setSideOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDE_KEY, next ? "1" : "0");
      } catch {
        // Storage blocked — just not remembered.
      }
      return next;
    });
  }

  function toggleDark() {
    setDark((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(THEME_KEY, next ? "dark" : "light");
      } catch {
        // Private browsing / storage blocked — theme just won't persist.
      }
      return next;
    });
  }

  return (
    <div
      id="admin-shell"
      suppressHydrationWarning
      className={`admin-gradient-bg relative min-h-dvh ${dark ? "admin-dark" : ""} ${hideAmounts ? "admin-hide-amounts" : ""}`}
    >
      {/* Must run before hydration to avoid a flash of the wrong theme. */}
      <script
        dangerouslySetInnerHTML={{
          __html: `try{if(localStorage.getItem(${JSON.stringify(THEME_KEY)})!=="light"){document.getElementById("admin-shell").classList.add("admin-dark")}if(localStorage.getItem(${JSON.stringify(HIDE_KEY)})==="1"){document.getElementById("admin-shell").classList.add("admin-hide-amounts")}}catch(e){}`,
        }}
      />

      {/* Large, heavily-blurred light sources drifting slowly across the
          background — layered on top of admin-gradient-bg's subtle
          position shift so there's a visible moving light, not just an
          almost-imperceptible color wash. Growli's Sky (#8FC7EF) and
          Steel (#5A7387) only — no amber. Fixed + overflow-hidden on the
          wrapper so the blobs never introduce page scroll. */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden print:hidden" aria-hidden="true">
        <div className="motion-safe:animate-glow-drift-a absolute -left-1/4 top-1/4 h-[36rem] w-[36rem] rounded-full bg-[#8FC7EF]/25 blur-3xl dark:bg-[#8FC7EF]/10" />
        <div className="motion-safe:animate-glow-drift-b absolute -right-1/4 bottom-1/4 h-[32rem] w-[32rem] rounded-full bg-[#5A7387]/20 blur-3xl dark:bg-[#5A7387]/15" />
      </div>

      <TopNav
        badgeCounts={badgeCounts}
        access={access}
        profile={profile}
        dark={dark}
        onToggleDark={toggleDark}
        hideAmounts={hideAmounts}
        onToggleHideAmounts={toggleHideAmounts}
      />
      <RailNav badgeCounts={badgeCounts} access={access} expanded={sideOpen} onToggleExpanded={toggleSide} />

      <CommandPalette access={access} />
      <NewOrderWatcher />

      <main className={`relative z-10 min-h-dvh pt-32 pb-24 md:pt-28 md:pb-0 print:p-0 transition-[padding] duration-200 ${sideOpen ? "md:ps-[19rem]" : "md:ps-[5.5rem]"}`}>
        <div className="mx-auto w-full max-w-[1600px] px-5 pb-8 md:px-10 md:pb-10 print:max-w-none print:p-0">
          {children}
        </div>
      </main>
    </div>
  );
}
