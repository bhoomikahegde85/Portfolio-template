"use client";

import { AnimatePresence, motion } from "framer-motion";
import { BriefcaseBusiness, Monitor, Moon, Sparkles, Sun } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { goToRecruiterMode } from "@/lib/actions";
import { SPRING_POP } from "@/lib/motion";
import { WALLPAPERS } from "@/lib/wallpapers";
import { usePreferences, type Magnification, type MotionPreference, type ThemePreference } from "@/store/preferences";
import { useUI } from "@/store/ui";
import { useWindows } from "@/store/windows";
import { Segmented } from "@/components/ui/AppLayout";
import { cx } from "@/components/ui/primitives";
import { useSystemDark } from "@/hooks/useEnvironment";
import { WallpaperThumb } from "./Wallpaper";

function Module({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx("rounded-[13px] bg-[rgba(255,255,255,0.45)] p-2.5 shadow-[0_0_0_0.5px_rgba(0,0,0,0.08),0_1px_3px_rgba(0,0,0,0.06)] dark:bg-[rgba(255,255,255,0.07)] dark:shadow-[0_0_0_0.5px_rgba(255,255,255,0.08)]", className)}>
      {children}
    </div>
  );
}

function RoundToggle({ active, label, onClick, children }: { active: boolean; label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className="flex flex-col items-center gap-1">
      <span
        className={cx(
          "flex h-[30px] w-[30px] items-center justify-center rounded-full transition-colors",
          active ? "bg-accent text-accent-contrast" : "bg-[rgba(0,0,0,0.1)] text-ink dark:bg-[rgba(255,255,255,0.14)]",
        )}
      >
        {children}
      </span>
      <span className="text-[11px] font-medium">{label}</span>
    </button>
  );
}

/** Control Centre: only real, working controls. */
export function ControlCentre() {
  const open = useUI((s) => s.controlCentreOpen);
  const setOpen = useUI((s) => s.setControlCentre);
  const p = usePreferences();
  const systemDark = useSystemDark();
  const dark = p.theme === "dark" || (p.theme === "system" && systemDark);
  const ref = useRef<HTMLDivElement>(null);
  const wallpapers = WALLPAPERS.filter((w) => !w.hidden || p.unlocked.includes(w.id));

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement;
      if (!ref.current?.contains(t) && !t.closest('[aria-label="Control Centre"]')) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    ref.current?.querySelector<HTMLElement>("button")?.focus();
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, setOpen]);

  const reduce = p.motion === "reduced";

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={ref}
          role="dialog"
          aria-label="Control Centre panel"
          initial={{ opacity: 0, y: -6, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -4, transition: { duration: 0.12 } }}
          transition={SPRING_POP}
          className="material-hud absolute right-0 top-[calc(100%+5px)] z-10 w-[322px] origin-top-right space-y-2 rounded-[16px] p-2.5 text-ink"
          style={{ boxShadow: "var(--shadow-pop), inset 0 0 0 0.5px var(--glass-edge)" }}
        >
          <Module>
            <p className="mb-2 text-[12px] font-semibold">Appearance</p>
            <div className="flex justify-around">
              {(
                [
                  ["light", "Light", <Sun key="l" size={15} />],
                  ["dark", "Dark", <Moon key="d" size={15} />],
                  ["system", "Auto", <Monitor key="s" size={15} />],
                ] as [ThemePreference, string, ReactNode][]
              ).map(([v, l, icon]) => (
                <RoundToggle key={v} active={p.theme === v} label={l} onClick={() => p.setTheme(v)}>
                  {icon}
                </RoundToggle>
              ))}
            </div>
          </Module>

          <div className="grid grid-cols-2 gap-2">
            <Module className="!p-0">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  goToRecruiterMode();
                }}
                className="flex h-full w-full items-center gap-2 rounded-[13px] p-2.5 text-left"
              >
                <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full bg-[#2c2a33] text-white dark:bg-white dark:text-[#2c2a33]">
                  <BriefcaseBusiness size={15} aria-hidden="true" />
                </span>
                <span className="text-[12px] font-semibold leading-tight">Recruiter Mode</span>
              </button>
            </Module>
            <Module className="!p-0">
              <button
                type="button"
                role="switch"
                aria-checked={reduce}
                onClick={() => p.setMotion(reduce ? "system" : "reduced")}
                className="flex h-full w-full items-center gap-2 rounded-[13px] p-2.5 text-left"
              >
                <span className={cx("flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full", reduce ? "bg-accent text-accent-contrast" : "bg-[rgba(0,0,0,0.1)] dark:bg-[rgba(255,255,255,0.14)]")}>
                  <Sparkles size={15} aria-hidden="true" />
                </span>
                <span className="text-[12px] font-semibold leading-tight">
                  Reduce Motion
                  <span className="block text-[11px] font-normal text-faint">{reduce ? "On" : "Off"}</span>
                </span>
              </button>
            </Module>
          </div>

          <Module>
            <p className="mb-2 text-[12px] font-semibold">Wallpaper</p>
            <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Wallpaper">
              {wallpapers.map((w) => (
                <button key={w.id} type="button" role="radio" aria-checked={p.wallpaper === w.id} title={w.name} onClick={() => p.setWallpaper(w.id)} className="group text-center">
                  <span className={cx("relative block aspect-[16/10] overflow-hidden rounded-[6px] ring-2", p.wallpaper === w.id ? "ring-[var(--accent)]" : "ring-transparent group-hover:ring-[var(--line-strong)]")}>
                    <WallpaperThumb id={w.id} dark={dark} />
                  </span>
                  <span className="mt-0.5 block truncate text-[10.5px] text-muted">{w.name}</span>
                </button>
              ))}
            </div>
          </Module>

          <Module className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold">Dock magnification</span>
              <Segmented<Magnification>
                size="sm"
                label="Dock magnification"
                value={p.magnification}
                onChange={p.setMagnification}
                options={[
                  { value: "off", label: "Off" },
                  { value: "subtle", label: "Subtle" },
                  { value: "expressive", label: "Large" },
                ]}
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold">Animations</span>
              <Segmented<MotionPreference>
                size="sm"
                label="Animations"
                value={p.motion}
                onChange={p.setMotion}
                options={[
                  { value: "system", label: "System" },
                  { value: "full", label: "Full" },
                  { value: "reduced", label: "Reduced" },
                ]}
              />
            </div>
          </Module>

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              useWindows.getState().open("settings");
            }}
            className="w-full rounded-[8px] px-2 py-1 text-left text-[12px] text-muted hover:bg-hover hover:text-ink"
          >
            System Settings…
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
