"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { APPS, DOCK_APPS, type AppId } from "@/lib/apps";
import { downloadResume, goToRecruiterMode, openFinderAt, openResume, toggleTheme } from "@/lib/actions";
import { SPRING_POP } from "@/lib/motion";
import { SHORTCUTS, altKey, modKey } from "@/lib/shortcuts";
import { usePreferences } from "@/store/preferences";
import { useUI } from "@/store/ui";
import { useWindows, type WindowState } from "@/store/windows";
import { AppIcon, type IconId } from "@/components/icons/AppIcons";
import { MenuList, type MenuEntry } from "@/components/ui/MenuList";
import { cx, Kbd } from "@/components/ui/primitives";

export function ContextMenu() {
  const menu = useUI((s) => s.contextMenu);
  const close = useUI((s) => s.closeContextMenu);
  const resetIcons = usePreferences((s) => s.resetIcons);
  const wm = useWindows.getState();

  useEffect(() => {
    if (!menu) return;
    const onDown = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest?.("[data-context-menu]")) close();
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("resize", close);
    };
  }, [menu, close]);

  const desktopEntries: MenuEntry[] = [
    { label: "New Finder Window", onSelect: () => openFinderAt("") },
    { label: "Open Terminal", onSelect: () => wm.open("terminal") },
    { separator: true },
    { label: "Change Wallpaper…", onSelect: () => wm.open("settings", { focus: "wallpaper" }) },
    { label: "Use Light/Dark Appearance", onSelect: toggleTheme },
    { label: "Clean Up", onSelect: resetIcons },
    { separator: true },
    { label: "Open Resume.pdf", onSelect: openResume },
    { label: "Download Resume", onSelect: downloadResume },
    { label: "Recruiter Mode", onSelect: goToRecruiterMode },
  ];

  return (
    <AnimatePresence>
      {menu && (
        <motion.div
          key={`${menu.x}-${menu.y}`}
          data-context-menu
          className="fixed z-[9400]"
          style={{ left: Math.min(menu.x, window.innerWidth - 230), top: Math.min(menu.y, window.innerHeight - (menu.entries ? 140 : 300)) }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.08 } }}
          exit={{ opacity: 0, transition: { duration: 0.15 } }}
        >
          <MenuList label="Context menu" onClose={() => close()} entries={menu.entries ?? desktopEntries} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Toasts() {
  const toasts = useUI((s) => s.toasts);
  return (
    <div aria-live="polite" role="status" className="pointer-events-none fixed inset-x-0 top-10 z-[9700] flex flex-col items-end gap-2 px-3">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={SPRING_POP}
            className="material-hud flex w-[330px] items-center gap-3 rounded-[14px] px-3.5 py-3 text-[13px] text-ink"
            style={{ boxShadow: "var(--shadow-pop), inset 0 0 0 0.5px var(--glass-edge)" }}
          >
            <AppIcon id="finder" size={30} />
            <span>
              <span className="block text-[12px] font-semibold">BhoomikaOS</span>
              <span className="block text-muted">{t.message}</span>
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function ShortcutsDialog() {
  const open = useUI((s) => s.shortcutsOpen);
  const setOpen = useUI((s) => s.setShortcuts);
  const [keys, setKeys] = useState({ mod: "Ctrl+", alt: "Alt+" });

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- platform detection after mount
    setKeys({ mod: modKey(), alt: altKey() });
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[9550] flex items-start justify-center pt-[14vh]" onPointerDown={(e) => e.target === e.currentTarget && setOpen(false)}>
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="shortcuts-title"
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.98, opacity: 0 }}
            transition={SPRING_POP}
            className="w-[420px] rounded-[12px] bg-window p-5 text-ink"
            style={{ boxShadow: "var(--shadow-window), var(--window-highlight)" }}
          >
            <h2 id="shortcuts-title" className="text-[15px] font-semibold">
              Keyboard Shortcuts
            </h2>
            <dl className="mt-3 divide-y divide-[var(--line)]">
              {SHORTCUTS.map((s) => (
                <div key={s.description} className="flex items-center justify-between gap-4 py-1.5 text-[13px]">
                  <dt className="text-muted">{s.description}</dt>
                  <dd>
                    <Kbd>{s.keys(keys.mod, keys.alt)}</Kbd>
                  </dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 flex justify-end">
              <button type="button" autoFocus onClick={() => setOpen(false)} className="h-[26px] rounded-[6px] bg-accent px-4 text-[13px] font-medium text-accent-contrast">
                Done
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/** Mission Control: every open window as a selectable card. */
export function MissionControl() {
  const open = useUI((s) => s.missionControlOpen);
  const setOpen = useUI((s) => s.setMissionControl);
  const windows = useWindows((s) => s.windows);
  const list = (Object.values(windows) as WindowState[]).sort((a, b) => a.openedAt - b.openedAt);
  const first = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    setTimeout(() => first.current?.focus(), 30);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-label="Mission Control"
          className="fixed inset-0 z-[9300] flex flex-col bg-[rgba(20,18,30,0.35)] backdrop-blur-[18px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onPointerDown={(e) => e.target === e.currentTarget && setOpen(false)}
        >
          <p className="pointer-events-none pt-10 text-center text-[13px] font-medium text-white/85">{list.length ? "Mission Control" : "No open windows"}</p>
          <div className="flex flex-1 flex-wrap content-center items-center justify-center gap-8 p-10" onPointerDown={(e) => e.target === e.currentTarget && setOpen(false)}>
            {list.map((w, i) => {
              const ratio = w.bounds.h / w.bounds.w;
              const width = Math.min(300, Math.max(200, w.bounds.w * 0.32));
              return (
                <motion.button
                  key={w.id}
                  ref={i === 0 ? first : undefined}
                  type="button"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: w.minimized ? 0.75 : 1, scale: 1 }}
                  transition={{ ...SPRING_POP, delay: i * 0.03 }}
                  whileHover={{ scale: 1.03 }}
                  onClick={() => {
                    setOpen(false);
                    useWindows.getState().open(w.id);
                  }}
                  className="group flex flex-col items-center gap-2"
                >
                  <span
                    className="relative block overflow-hidden rounded-[8px] bg-window ring-[3px] ring-transparent transition-shadow group-hover:ring-[var(--accent)] group-focus-visible:ring-[var(--accent)]"
                    style={{ width, height: width * ratio, boxShadow: "0 20px 40px rgba(0,0,0,0.35), 0 0 0 0.5px rgba(0,0,0,0.3)" }}
                  >
                    <span className="flex h-[14px] items-center gap-[3px] border-b border-line bg-[var(--titlebar)] px-1.5">
                      <i className="h-[5px] w-[5px] rounded-full bg-[#ff5f57]" />
                      <i className="h-[5px] w-[5px] rounded-full bg-[#febc2e]" />
                      <i className="h-[5px] w-[5px] rounded-full bg-[#28c840]" />
                    </span>
                    <span className="flex h-[calc(100%-14px)] items-center justify-center bg-[var(--window-alt)]">
                      <AppIcon id={w.id} size={Math.min(72, width * ratio * 0.45)} />
                    </span>
                  </span>
                  <span className="rounded-full bg-black/45 px-2.5 py-0.5 text-[12px] font-medium text-white">
                    {APPS[w.id].title}
                    {w.minimized ? " · minimised" : ""}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const LAUNCHPAD_ITEMS: { id: string; label: string; icon: IconId; run: () => void }[] = [
  ...DOCK_APPS.map((id: AppId) => ({ id, label: APPS[id].title, icon: id as IconId, run: () => useWindows.getState().open(id) })),
  { id: "resume", label: "Resume.pdf", icon: "resume", run: openResume },
  { id: "recruiter", label: "Recruiter Mode", icon: "recruiter", run: goToRecruiterMode },
];

/** Launchpad: full-screen, searchable application grid. */
export function Launchpad() {
  const open = useUI((s) => s.launchpadOpen);
  const setOpen = useUI((s) => s.setLaunchpad);
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const items = useMemo(() => LAUNCHPAD_ITEMS.filter((i) => i.label.toLowerCase().includes(q.trim().toLowerCase())), [q]);

  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset when shown
    setQ("");
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    setTimeout(() => inputRef.current?.focus(), 40);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-label="Launchpad"
          className="fixed inset-0 z-[9350] flex flex-col items-center bg-[rgba(30,26,46,0.3)] backdrop-blur-[30px] backdrop-saturate-150"
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
          onPointerDown={(e) => e.target === e.currentTarget && setOpen(false)}
        >
          <label className="relative mt-12 w-[240px]">
            <span className="sr-only">Search applications</span>
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-white/75" aria-hidden="true" />
            <input
              ref={inputRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && items[0]) {
                  setOpen(false);
                  items[0].run();
                }
              }}
              placeholder="Search"
              className="h-7 w-full rounded-[7px] bg-white/20 pl-8 pr-2 text-[13px] text-white outline-none ring-[0.5px] ring-white/30 placeholder:text-white/70 focus:bg-white/25"
            />
          </label>
          <ul
            className="grid w-full max-w-[1000px] flex-1 content-center grid-cols-3 gap-x-6 gap-y-10 px-10 sm:grid-cols-5 lg:grid-cols-6"
            onPointerDown={(e) => e.target === e.currentTarget && setOpen(false)}
          >
            {items.map((it, i) => (
              <motion.li key={it.id} initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ ...SPRING_POP, delay: i * 0.015 }} className="flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    it.run();
                  }}
                  className="flex w-[120px] flex-col items-center gap-2 rounded-[14px] p-2 active:brightness-90"
                >
                  <AppIcon id={it.icon} size={92} />
                  <span className={cx("w-full truncate text-center text-[13px] font-medium text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.6)]")}>{it.label}</span>
                </button>
              </motion.li>
            ))}
            {items.length === 0 && <li className="col-span-full text-center text-[14px] text-white/80">No applications match “{q}”.</li>}
          </ul>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
