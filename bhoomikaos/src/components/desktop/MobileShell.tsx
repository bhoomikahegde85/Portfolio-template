"use client";

import { useEffect, useRef } from "react";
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
 * History entries the shell pushes. `shell` identifies this page load, so
 * entries left over from before a reload or tab restore count as home.
 * `idx` is the entry's position above the home entry.
 */
type ShellHistoryState = { shell?: string; idx?: number } | null;
let shellToken: string | undefined;
/** Made on first use, inside effects, so nothing random runs during render. */
const token = () => (shellToken ??= `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`);

/**
 * Gives each opened app a history entry, so the browser's Back button and
 * the iOS edge swipe step back through apps to the home screen instead of
 * leaving the site. `entries` mirrors the entries this shell pushed.
 */
function useAppHistory(activeId: AppId | undefined) {
  const entries = useRef<{ id: AppId; idx: number }[]>([]);
  const pos = useRef(0);

  // Back/Forward: close every app whose entry sits above the one returned to.
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const st = e.state as ShellHistoryState;
      const target = st?.shell === token() && typeof st.idx === "number" ? st.idx : 0;
      const { close } = useWindows.getState();
      const list = entries.current;
      while (list.length > 0 && list[list.length - 1].idx > target) close(list.pop()!.id);
      pos.current = target;
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Keep history in step with what is on screen.
  useEffect(() => {
    const list = entries.current;
    if (list.length > 0 && list[list.length - 1].id === activeId) return;
    const i = activeId ? list.findIndex((e) => e.id === activeId) : -1;
    // An app opened for the first time, or an older one brought back to the
    // front over apps that are still open (an in-app link): push an entry.
    const { windows } = useWindows.getState();
    const coversOpenApp = i !== -1 && list.slice(i + 1).some((e) => windows[e.id]?.minimized === false);
    if (activeId && (i === -1 || coversOpenApp)) {
      if (i !== -1) list.splice(i, 1);
      pos.current += 1;
      window.history.pushState({ shell: token(), idx: pos.current } satisfies ShellHistoryState, "");
      list.push({ id: activeId, idx: pos.current });
      return;
    }
    // Apps were closed without Back (Home button, Spotlight, keyboard):
    // drop their entries so the next Back press is not a dead one.
    const targetIdx = i === -1 ? 0 : list[i].idx;
    const drop = pos.current - targetIdx;
    list.length = i + 1;
    pos.current = targetIdx;
    if (drop > 0) window.history.go(-drop);
  }, [activeId]);
}

/**
 * Phones get a native-feeling home screen and full-screen apps instead of
 * draggable windows. It shares the window store: the topmost window shows.
 */
export function MobileShell() {
  const windows = useWindows((s) => s.windows);
  const { open, closeAll } = useWindows.getState();
  const setSpotlight = useUI((s) => s.setSpotlight);
  const theme = usePreferences((s) => s.theme);
  const systemDark = useSystemDark();
  const isDark = theme === "dark" || (theme === "system" && systemDark);
  const { profile, experience } = portfolio;
  const current = experience.find((e) => e.end === "Present");

  const active = (Object.values(windows) as WindowState[]).filter((w) => !w.minimized).sort((a, b) => b.z - a.z)[0];
  const grid = DOCK_APPS.filter((id) => !DOCKED.includes(id));
  useAppHistory(active?.id);

  const title = active ? (active.id === "preview" && active.payload.doc?.title) || APPS[active.id].title : "";

  return (
    <div className="mobile-shell fixed inset-0 flex flex-col text-ink">
      <header
        inert={!!active}
        className="mobile-safe-top mobile-safe-x relative z-20 flex shrink-0 items-center justify-between"
        style={{ color: "var(--menubar-text)" }}
      >
        <div aria-hidden="true" className="material-menubar absolute inset-0 -z-10" />
        <span className="flex h-11 items-center gap-1.5 pl-3 text-[14px] font-semibold">
          <Monogram size={17} /> <span className="max-[359px]:sr-only">BhoomikaOS</span>
        </span>
        <div className="flex items-center pr-1">
          <button type="button" onClick={goToRecruiterMode} className="flex h-11 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-medium">
            <BriefcaseBusiness size={15} aria-hidden="true" /> Recruiter
          </button>
          <button type="button" onClick={() => setSpotlight(true)} aria-label="Search" className="flex h-11 w-11 items-center justify-center rounded-full">
            <Search size={17} aria-hidden="true" />
          </button>
          <button type="button" onClick={toggleTheme} aria-label={isDark ? "Use light appearance" : "Use dark appearance"} className="flex h-11 w-11 items-center justify-center rounded-full">
            {isDark ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
          </button>
        </div>
      </header>

      <main inert={!!active} className="mobile-home scroll-area mobile-safe-x relative z-10 min-h-0 flex-1 overflow-y-auto overflow-x-hidden" aria-label="Home">
        <div className="mx-auto max-w-3xl px-5 pt-5">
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

          <ul className="mt-7 grid grid-cols-4 gap-x-2 gap-y-6 min-[600px]:grid-cols-6 min-[900px]:grid-cols-8">
            {grid.map((id) => (
              <li key={id} className="min-w-0">
                <button type="button" onClick={() => open(id)} className="flex w-full flex-col items-center gap-1.5">
                  <AppIcon id={id} size={62} />
                  <span className="w-full truncate text-center text-[11.5px] font-medium wp-label">{APPS[id].title}</span>
                </button>
              </li>
            ))}
            <li className="min-w-0">
              <button type="button" onClick={openResume} className="flex w-full flex-col items-center gap-1.5">
                <AppIcon id="resume" size={62} />
                <span className="w-full truncate text-center text-[11.5px] font-medium wp-label">Resume</span>
              </button>
            </li>
          </ul>
        </div>
      </main>

      <AnimatePresence>
        {active && (
          <motion.section
            key={active.id}
            aria-label={title}
            className="fixed inset-0 z-30 flex flex-col bg-window"
            initial={{ y: "4%", opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "4%", opacity: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 38 }}
          >
            <div className="mobile-safe-top mobile-safe-x shrink-0 border-b border-line bg-[var(--titlebar)]">
              <div className="relative flex h-11 items-center px-1.5">
                {/* Home goes home, like the iOS home gesture; Back steps through apps. */}
                <button type="button" onClick={closeAll} className="relative z-10 flex h-11 items-center pr-3 text-[16px] text-accent">
                  <ChevronLeft size={22} aria-hidden="true" /> Home
                </button>
                <h2 className="pointer-events-none absolute inset-x-[88px] truncate text-center text-[16px] font-semibold">{title}</h2>
              </div>
            </div>
            <div className="mobile-safe-bottom mobile-safe-x relative min-h-0 flex-1 overflow-hidden">
              <WindowContextProvider value={{ id: active.id, focused: true, chrome: APPS[active.id].chrome, compact: true }}>
                <AppContent id={active.id} payload={active.payload} compact />
              </WindowContextProvider>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* iOS hides the dock inside apps; here it would cover a sixth of the screen. */}
      <AnimatePresence>
        {!active && (
          <motion.nav
            key="dock"
            aria-label="Dock"
            className="mobile-dock fixed inset-x-3 z-40 mx-auto max-w-md"
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 38 }}
          >
            <ul className="dock-tray flex h-[78px] items-center justify-around rounded-[28px] px-2">
              {DOCKED.map((id) => (
                <li key={id}>
                  <button type="button" onClick={() => open(id)} aria-label={APPS[id].title} className="block">
                    <AppIcon id={id} size={58} />
                  </button>
                </li>
              ))}
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </div>
  );
}
