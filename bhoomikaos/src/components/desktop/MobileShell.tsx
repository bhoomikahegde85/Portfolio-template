"use client";

import { AnimatePresence, motion } from "framer-motion";
import { BriefcaseBusiness, ChevronLeft, Moon, Search, Sun } from "lucide-react";
import { APPS, DOCK_APPS, type AppId } from "@/lib/apps";
import { goToRecruiterMode, openResume, toggleTheme } from "@/lib/actions";
import { usePreferences } from "@/store/preferences";
import { useUI } from "@/store/ui";
import { useWindows, type WindowState } from "@/store/windows";
import { AppIcon } from "@/components/icons/AppIcons";
import { Monogram } from "@/components/ui/Monogram";
import { useSystemDark } from "@/hooks/useEnvironment";
import { portfolio } from "@/data/portfolio";
import { AppContent } from "./AppContent";
import { WindowContextProvider } from "./WindowFrame";

const DOCKED: AppId[] = ["about", "experience", "research", "contact"];

/**
 * Phones get a native-feeling home screen and full-screen apps instead of
 * draggable windows. It shares the window store: the topmost window shows.
 */
export function MobileShell() {
  const windows = useWindows((s) => s.windows);
  const { open, close } = useWindows.getState();
  const setSpotlight = useUI((s) => s.setSpotlight);
  const theme = usePreferences((s) => s.theme);
  const systemDark = useSystemDark();
  const isDark = theme === "dark" || (theme === "system" && systemDark);
  const { profile, experience } = portfolio;
  const current = experience.find((e) => e.end === "Present");

  const active = (Object.values(windows) as WindowState[]).filter((w) => !w.minimized).sort((a, b) => b.z - a.z)[0];
  const grid = DOCK_APPS.filter((id) => !DOCKED.includes(id));

  return (
    <div className="fixed inset-0 flex flex-col text-ink">
      <header className="relative z-20 flex h-11 shrink-0 items-center justify-between px-3" style={{ color: "var(--menubar-text)" }}>
        <div aria-hidden="true" className="material-menubar absolute inset-0 -z-10" />
        <span className="flex items-center gap-1.5 text-[14px] font-semibold">
          <Monogram size={17} /> BhoomikaOS
        </span>
        <div className="flex items-center">
          <button type="button" onClick={goToRecruiterMode} className="flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-medium">
            <BriefcaseBusiness size={15} aria-hidden="true" /> Recruiter
          </button>
          <button type="button" onClick={() => setSpotlight(true)} aria-label="Search" className="flex h-9 w-9 items-center justify-center rounded-full">
            <Search size={17} aria-hidden="true" />
          </button>
          <button type="button" onClick={toggleTheme} aria-label={isDark ? "Use light appearance" : "Use dark appearance"} className="flex h-9 w-9 items-center justify-center rounded-full">
            {isDark ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
          </button>
        </div>
      </header>

      <main className="scroll-area relative z-10 flex-1 overflow-y-auto px-5 pb-32 pt-5" aria-label="Home">
        <button type="button" onClick={() => open("about")} className="material-hud w-full rounded-[22px] p-4 text-left shadow-[0_0_0_0.5px_var(--glass-edge),0_8px_24px_rgba(0,0,0,0.12)]">
          <span className="flex items-center gap-3">
            <AppIcon id="about" size={44} />
            <span className="min-w-0">
              <span className="block text-[17px] font-semibold leading-tight">{profile.name}</span>
              <span className="block text-[13px] text-muted">{profile.title}</span>
            </span>
          </span>
          {current && (
            <span className="mt-3 block text-[13px] text-muted">
              {current.role} at {current.organisation}
            </span>
          )}
        </button>

        <ul className="mt-7 grid grid-cols-4 gap-x-2 gap-y-6">
          {grid.map((id) => (
            <li key={id}>
              <button type="button" onClick={() => open(id)} className="flex w-full flex-col items-center gap-1.5">
                <AppIcon id={id} size={62} />
                <span className="w-full truncate text-center text-[11.5px] font-medium wp-label">{APPS[id].title}</span>
              </button>
            </li>
          ))}
          <li>
            <button type="button" onClick={openResume} className="flex w-full flex-col items-center gap-1.5">
              <AppIcon id="resume" size={62} />
              <span className="text-[11.5px] font-medium wp-label">Resume</span>
            </button>
          </li>
        </ul>
      </main>

      <AnimatePresence>
        {active && (
          <motion.section
            key={active.id}
            aria-label={APPS[active.id].title}
            className="fixed inset-0 z-30 flex flex-col bg-window"
            initial={{ y: "4%", opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "4%", opacity: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 38 }}
          >
            <div className="flex h-11 shrink-0 items-center border-b border-line bg-[var(--titlebar)] px-1.5">
              <button type="button" onClick={() => close(active.id)} className="flex h-9 items-center pr-3 text-[16px] text-accent">
                <ChevronLeft size={22} aria-hidden="true" /> Home
              </button>
              <h2 className="absolute left-1/2 -translate-x-1/2 text-[16px] font-semibold">{APPS[active.id].title}</h2>
            </div>
            <div className="relative min-h-0 flex-1 pb-[84px]">
              <WindowContextProvider value={{ id: active.id, focused: true, chrome: APPS[active.id].chrome, compact: true }}>
                <AppContent id={active.id} payload={active.payload} compact />
              </WindowContextProvider>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <nav aria-label="Dock" className="fixed inset-x-3 bottom-3 z-40">
        <ul className="dock-tray flex h-[78px] items-center justify-around rounded-[28px] px-2">
          {DOCKED.map((id) => (
            <li key={id}>
              <button type="button" onClick={() => open(id)} aria-label={APPS[id].title} aria-current={active?.id === id ? "page" : undefined} className="block">
                <AppIcon id={id} size={58} />
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
