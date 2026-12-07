"use client";

import { AnimatePresence, motion } from "framer-motion";
import { BriefcaseBusiness, Moon, Search, Sun } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { APPS } from "@/lib/apps";
import { copyEmail, copyText, downloadResume, goToRecruiterMode, openFinderAt, openResume, toggleTheme } from "@/lib/actions";
import { MENU_FADE } from "@/lib/motion";
import { altKey, modKey } from "@/lib/shortcuts";
import { usePreferences } from "@/store/preferences";
import { useUI } from "@/store/ui";
import { useWindows, type WindowState } from "@/store/windows";
import { Monogram } from "@/components/ui/Monogram";
import { MenuList, type MenuEntry } from "@/components/ui/MenuList";
import { cx } from "@/components/ui/primitives";
import { useSystemDark } from "@/hooks/useEnvironment";
import { ControlCentre } from "./ControlCentre";

export const MENUBAR_HEIGHT = 26;

function Clock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = setInterval(tick, 10_000);
    return () => clearInterval(id);
  }, []);
  if (!now) return <span className="inline-block w-24" />;
  const date = now.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
  const time = now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  return (
    <time dateTime={now.toISOString()} className="whitespace-nowrap tabular-nums" aria-label={`${date}, ${time}`}>
      <span className="hidden lg:inline">{date.replace(",", "")}&nbsp;&nbsp;</span>
      {time}
    </time>
  );
}

function ControlCentreGlyph() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.3">
      <rect x="1.5" y="2.5" width="13" height="4.5" rx="2.25" />
      <circle cx="11.7" cy="4.75" r="1.2" fill="currentColor" stroke="none" />
      <rect x="1.5" y="9" width="13" height="4.5" rx="2.25" />
      <circle cx="4.3" cy="11.25" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function MenuBar() {
  const [open, setOpen] = useState<number | null>(null);
  const [keys, setKeys] = useState({ mod: "Ctrl+", alt: "Alt+" });
  const barRef = useRef<HTMLDivElement>(null);
  const triggerRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const windows = useWindows((s) => s.windows);
  const focusedId = useWindows((s) => s.focusedId);
  const wm = useWindows.getState();
  const theme = usePreferences((s) => s.theme);
  const systemDark = useSystemDark();
  const isDark = theme === "dark" || (theme === "system" && systemDark);
  const ccOpen = useUI((s) => s.controlCentreOpen);
  const ui = useUI.getState();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- platform detection after mount
    setKeys({ mod: modKey(), alt: altKey() });
  }, []);

  useEffect(() => {
    if (open === null) return;
    const onDown = (e: PointerEvent) => {
      if (!barRef.current?.contains(e.target as Node)) setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const openList = (Object.values(windows) as WindowState[]).sort((a, b) => a.openedAt - b.openedAt);
  const focused = focusedId ? windows[focusedId] : undefined;
  const appName = focused ? APPS[focused.id].menuTitle : "Finder";
  const { mod, alt } = keys;

  const menus: { label: string; bold?: boolean; logo?: boolean; entries: MenuEntry[] }[] = [
    {
      label: "BhoomikaOS",
      logo: true,
      entries: [
        { label: "About Bhoomika", onSelect: () => wm.open("about") },
        { separator: true },
        { label: "System Settings…", onSelect: () => wm.open("settings") },
        { label: "Control Centre", onSelect: () => ui.setControlCentre(true) },
        { separator: true },
        { label: "Recruiter Mode", shortcut: `${alt}R`, onSelect: goToRecruiterMode },
        { label: "Download Resume", onSelect: downloadResume },
      ],
    },
    {
      label: appName,
      bold: true,
      entries: focused
        ? [
            { label: `About ${APPS[focused.id].menuTitle}`, onSelect: () => wm.open("about") },
            { separator: true },
            { label: "Settings…", onSelect: () => wm.open("settings") },
            { separator: true },
            { label: `Hide ${APPS[focused.id].menuTitle}`, shortcut: `${alt}M`, onSelect: () => wm.minimize(focused.id) },
            { label: `Quit ${APPS[focused.id].menuTitle}`, shortcut: `${alt}W`, onSelect: () => wm.close(focused.id) },
          ]
        : [
            { label: "About Finder", onSelect: () => wm.open("about") },
            { separator: true },
            { label: "Settings…", onSelect: () => wm.open("settings") },
            { label: "Close All Windows", disabled: openList.length === 0, onSelect: () => wm.closeAll() },
          ],
    },
    {
      label: "File",
      entries: [
        { label: "New Finder Window", onSelect: () => openFinderAt("") },
        { label: "New Terminal Window", onSelect: () => wm.open("terminal") },
        { separator: true },
        { label: "Open Resume.pdf", onSelect: openResume },
        { label: "Download Resume", onSelect: downloadResume },
        { separator: true },
        { label: "Close Window", shortcut: `${alt}W`, disabled: !focused, onSelect: () => focused && wm.close(focused.id) },
      ],
    },
    {
      label: "Edit",
      entries: [
        { label: "Copy Email Address", onSelect: () => void copyEmail() },
        { label: "Copy Link to Portfolio", onSelect: () => void copyText(window.location.origin, "Link copied") },
        { separator: true },
        { label: "Find…", shortcut: `${mod}K`, onSelect: () => ui.setSpotlight(true) },
      ],
    },
    {
      label: "View",
      entries: [
        { label: isDark ? "Use Light Appearance" : "Use Dark Appearance", shortcut: `${alt}T`, onSelect: toggleTheme },
        { separator: true },
        { label: "Mission Control", shortcut: `${alt}↑`, onSelect: () => ui.setMissionControl(true) },
        { label: "Launchpad", shortcut: `${alt}L`, onSelect: () => ui.setLaunchpad(true) },
        { label: "Show Desktop", shortcut: `${alt}D`, onSelect: () => wm.minimizeAll() },
        { separator: true },
        { label: "Recruiter Mode", shortcut: `${alt}R`, onSelect: goToRecruiterMode },
      ],
    },
    {
      label: "Go",
      entries: [
        { label: "Home", onSelect: () => openFinderAt("") },
        { label: "About Me", onSelect: () => openFinderAt("About Me") },
        { label: "Applications", onSelect: () => openFinderAt("Applications") },
        { separator: true },
        { label: "Experience", onSelect: () => openFinderAt("Experience") },
        { label: "Research", onSelect: () => openFinderAt("Research") },
        { label: "Projects", onSelect: () => openFinderAt("Projects") },
        { label: "Education", onSelect: () => openFinderAt("Education") },
        { label: "Beyond Work", onSelect: () => openFinderAt("Beyond Work") },
        { label: "Publications", onSelect: () => openFinderAt("Publications") },
      ],
    },
    {
      label: "Window",
      entries: [
        { label: "Minimise", shortcut: `${alt}M`, disabled: !focused, onSelect: () => focused && wm.minimize(focused.id) },
        { label: focused?.maximized ? "Restore" : "Zoom", shortcut: `${alt}Z`, disabled: !focused, onSelect: () => focused && wm.toggleMaximize(focused.id) },
        { separator: true },
        { label: "Bring All to Front", disabled: openList.length === 0, onSelect: () => wm.restoreAll() },
        { label: "Mission Control", onSelect: () => ui.setMissionControl(true) },
        ...(openList.length
          ? ([{ separator: true }] as MenuEntry[]).concat(
              openList.map((w) => ({ label: APPS[w.id].title, checked: w.id === focusedId, onSelect: () => wm.focus(w.id) })),
            )
          : []),
      ],
    },
    {
      label: "Help",
      entries: [
        { label: "Search Portfolio", shortcut: `${mod}K`, onSelect: () => ui.setSpotlight(true) },
        { label: "Keyboard Shortcuts", shortcut: "?", onSelect: () => ui.setShortcuts(true) },
        { separator: true },
        { label: "Contact Bhoomika", onSelect: () => wm.open("contact") },
        { label: "Recruiter Mode", onSelect: goToRecruiterMode },
      ],
    },
  ];

  const close = (restore?: boolean) => {
    const idx = open;
    setOpen(null);
    if (restore && idx !== null) triggerRefs.current[idx]?.focus();
  };

  const iconBtn = "flex h-full items-center rounded-[5px] px-[7px] hover:bg-[rgba(0,0,0,0.08)] dark:hover:bg-[rgba(255,255,255,0.14)]";

  return (
    <header
      ref={barRef}
      className="no-print absolute inset-x-0 top-0 z-[9000] flex select-none items-center justify-between px-[7px] text-[13px]"
      style={{ height: MENUBAR_HEIGHT, color: "var(--menubar-text)" }}
    >
      {/* The blur lives on a sibling layer so dropdown menus get their own backdrop. */}
      <div aria-hidden="true" className="material-menubar absolute inset-0 -z-10 shadow-[inset_0_-0.5px_0_rgba(0,0,0,0.12)] dark:shadow-[inset_0_-0.5px_0_rgba(0,0,0,0.5)]" />
      <nav aria-label="Menu bar" className="flex h-full min-w-0 items-center py-[2px]">
        {menus.map((m, i) => (
          <div key={m.label + i} className={cx("relative h-full", i > 2 && "hidden md:block", i > 5 && "hidden lg:block")}>
            <button
              ref={(el) => {
                triggerRefs.current[i] = el;
              }}
              type="button"
              aria-haspopup="menu"
              aria-expanded={open === i}
              onClick={() => setOpen(open === i ? null : i)}
              onPointerEnter={() => open !== null && open !== i && setOpen(i)}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setOpen(i);
                } else if (e.key === "ArrowRight") {
                  e.preventDefault();
                  triggerRefs.current[(i + 1) % menus.length]?.focus();
                } else if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  triggerRefs.current[(i - 1 + menus.length) % menus.length]?.focus();
                }
              }}
              className={cx(
                "flex h-full items-center whitespace-nowrap rounded-[5px] outline-none focus-visible:bg-[rgba(0,0,0,0.1)]",
                m.logo ? "px-[10px]" : "px-[9px]",
                open === i && "bg-[rgba(0,0,0,0.1)] dark:bg-[rgba(255,255,255,0.16)]",
                m.bold && "font-semibold",
              )}
            >
              {m.logo ? (
                <>
                  <Monogram size={15} />
                  <span className="sr-only">BhoomikaOS menu</span>
                </>
              ) : (
                m.label
              )}
            </button>
            <AnimatePresence>
              {open === i && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.18 } }}
                  transition={MENU_FADE}
                  className="absolute left-0 top-[calc(100%+3px)]"
                >
                  <MenuList label={m.label} entries={m.entries} onClose={close} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </nav>

      <div className="flex h-full items-center gap-px py-[2px]">
        <button type="button" onClick={goToRecruiterMode} className={cx(iconBtn, "gap-1.5 font-medium")} title={`Recruiter Mode (${alt}R)`}>
          <BriefcaseBusiness size={14} strokeWidth={1.8} aria-hidden="true" />
          <span className="hidden sm:inline">Recruiter Mode</span>
        </button>
        <button type="button" onClick={() => ui.setSpotlight(true)} className={iconBtn} aria-label={`Spotlight Search (${mod}K)`} title={`Spotlight (${mod}K)`}>
          <Search size={14} strokeWidth={2} aria-hidden="true" />
        </button>
        <div className="relative h-full">
          <button
            type="button"
            onClick={() => ui.setControlCentre(!ccOpen)}
            aria-expanded={ccOpen}
            aria-haspopup="dialog"
            className={cx(iconBtn, ccOpen && "bg-[rgba(0,0,0,0.1)] dark:bg-[rgba(255,255,255,0.16)]")}
            aria-label="Control Centre"
            title="Control Centre"
          >
            <ControlCentreGlyph />
          </button>
          <ControlCentre />
        </div>
        <button type="button" onClick={toggleTheme} className={iconBtn} aria-label={isDark ? "Use light appearance" : "Use dark appearance"} title={isDark ? "Light appearance" : "Dark appearance"}>
          {isDark ? <Sun size={14} strokeWidth={2} aria-hidden="true" /> : <Moon size={14} strokeWidth={2} aria-hidden="true" />}
        </button>
        <span className="hidden px-[8px] sm:inline">
          <Clock />
        </span>
      </div>
    </header>
  );
}
