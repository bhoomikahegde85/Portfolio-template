"use client";

import { MotionConfig } from "framer-motion";
import { useEffect } from "react";
import { DOCK_APPS, isAppId } from "@/lib/apps";
import { goToRecruiterMode, toggleTheme } from "@/lib/actions";
import { usePreferences } from "@/store/preferences";
import { isDarkWallpaper, wantsLightLabels } from "@/lib/wallpapers";
import { useUI } from "@/store/ui";
import { useWindows } from "@/store/windows";
import { MOBILE_QUERY, useIsMobile, useMounted, useReducedMotion, useSystemDark } from "@/hooks/useEnvironment";
import { MenuBar } from "./MenuBar";
import { Dock } from "./Dock";
import { DesktopIcons } from "./DesktopIcons";
import { WindowLayer } from "./WindowLayer";
import { Spotlight } from "./Spotlight";
import { ContextMenu, Launchpad, MissionControl, ShortcutsDialog, Toasts } from "./Overlays";
import { MobileShell } from "./MobileShell";
import { WallpaperView } from "./Wallpaper";

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "KeyB", "KeyA"];
const SESSION_KEY = "bhoomikaos.session";

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
}

function useIsDark() {
  const theme = usePreferences((s) => s.theme);
  const systemDark = useSystemDark();
  return theme === "dark" || (theme === "system" && systemDark);
}

/** Keeps <html> classes in sync with theme and motion preferences. */
function useAppearance() {
  const motion = usePreferences((s) => s.motion);
  const wallpaper = usePreferences((s) => s.wallpaper);
  const dark = useIsDark();
  useEffect(() => {
    const c = document.documentElement.classList;
    c.toggle("dark", dark);
    // Menu bar, dock and desktop labels adapt to a dark wallpaper even in light mode.
    c.toggle("wallpaper-dark", isDarkWallpaper(wallpaper));
    c.toggle("wallpaper-mid", wantsLightLabels(wallpaper));
    c.toggle("reduce-motion", motion === "reduced");
    c.toggle("force-motion", motion === "full");
  }, [dark, motion, wallpaper]);
}

/** Storage can throw when the browser blocks it (e.g. iOS "Block All Cookies"). */
function readSessionFlag(): boolean {
  try {
    return sessionStorage.getItem(SESSION_KEY) !== null;
  } catch {
    return true;
  }
}

function writeSessionFlag() {
  try {
    sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    // Storage unavailable; the welcome window may show again on reload.
  }
}

export function Wallpaper() {
  const id = usePreferences((s) => s.wallpaper);
  const dark = useIsDark();
  return (
    <div aria-hidden="true" className="fixed inset-0 overflow-hidden bg-canvas" style={{ transform: "translateZ(0)" }}>
      <WallpaperView id={id} dark={dark} />
    </div>
  );
}

export function BhoomikaOS() {
  const mounted = useMounted();
  const isMobile = useIsMobile();
  const reduced = useReducedMotion();
  const wallpaper = usePreferences((s) => s.wallpaper);
  useAppearance();

  // The desktop owns the viewport; Recruiter Mode (a normal page) scrolls.
  useEffect(() => {
    document.documentElement.classList.add("os-locked");
    return () => document.documentElement.classList.remove("os-locked");
  }, []);


  useEffect(() => {
    const sync = () => useWindows.getState().setViewport({ w: window.innerWidth, h: window.innerHeight });
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);

  // Deep links (?open=research&focus=canine-eeg), otherwise the About window
  // opens once per visit. Closing it is respected for the rest of the visit.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const openParam = params.get("open");
    const wm = useWindows.getState();
    if (openParam && isAppId(openParam)) {
      const focus = params.get("focus") ?? undefined;
      wm.open(openParam, focus ? { focus } : {});
    } else if (!readSessionFlag() && !window.matchMedia(MOBILE_QUERY).matches) {
      wm.open("about");
    }
    writeSessionFlag();
    usePreferences.getState().setWelcomeSeen(true);
  }, []);

  useEffect(() => {
    let konami = 0;
    const onKey = (e: KeyboardEvent) => {
      const ui = useUI.getState();
      const wm = useWindows.getState();

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        ui.toggleSpotlight();
        return;
      }
      if (e.key === "Escape") {
        if (ui.contextMenu) ui.closeContextMenu();
        if (ui.spotlightOpen) ui.setSpotlight(false);
        return;
      }
      if (e.key === "F3" || (e.ctrlKey && e.key === "ArrowUp")) {
        e.preventDefault();
        ui.setMissionControl(!ui.missionControlOpen);
        return;
      }
      if (e.key === "F4") {
        e.preventDefault();
        ui.setLaunchpad(!ui.launchpadOpen);
        return;
      }

      if (!isTyping(e.target)) {
        konami = e.code === KONAMI[konami] ? konami + 1 : e.code === KONAMI[0] ? 1 : 0;
        if (konami === KONAMI.length) {
          konami = 0;
          const prefs = usePreferences.getState();
          prefs.unlock("aurora");
          prefs.setWallpaper("aurora");
          ui.notify("Hidden wallpaper unlocked: Aurora");
        }
      }

      if (e.altKey && !e.metaKey && !e.ctrlKey) {
        // Option/Alt types characters (e.g. @ on some layouts): never hijack it in a text field.
        if (isTyping(e.target)) return;
        const focused = wm.focusedId;
        const digit = /^Digit(\d)$/.exec(e.code);
        if (digit) {
          const n = digit[1] === "0" ? 9 : Number(digit[1]) - 1;
          const app = DOCK_APPS[n];
          if (app) {
            e.preventDefault();
            wm.open(app);
          }
          return;
        }
        const handlers: Record<string, () => void> = {
          KeyW: () => focused && wm.close(focused),
          KeyM: () => focused && wm.minimize(focused),
          KeyZ: () => focused && wm.toggleMaximize(focused),
          Backquote: () => wm.cycleFocus(e.shiftKey ? -1 : 1),
          KeyD: () => wm.minimizeAll(),
          KeyT: () => toggleTheme(),
          KeyR: () => goToRecruiterMode(),
          KeyL: () => ui.setLaunchpad(!ui.launchpadOpen),
          ArrowUp: () => ui.setMissionControl(!ui.missionControlOpen),
        };
        const h = handlers[e.code];
        if (h) {
          e.preventDefault();
          h();
        }
        return;
      }

      if (e.key === "?" && !isTyping(e.target)) {
        e.preventDefault();
        ui.setShortcuts(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <MotionConfig reducedMotion={reduced ? "always" : "never"}>
      <Wallpaper />
      {mounted &&
        (isMobile ? (
          <MobileShell />
        ) : (
          <div className="fixed inset-0 overflow-hidden">
            <main
              id="desktop"
              aria-label="Desktop"
              className="absolute inset-0"
              onContextMenu={(e) => {
                if ((e.target as HTMLElement).closest("[role=dialog]")) return;
                e.preventDefault();
                useUI.getState().openContextMenu(e.clientX, e.clientY);
              }}
            >
              <DesktopIcons onDark={wantsLightLabels(wallpaper)} />
              <WindowLayer />
            </main>
            <MenuBar />
            <Dock />
            <ContextMenu />
            <MissionControl />
            <Launchpad />
          </div>
        ))}
      {mounted && (
        <>
          <Spotlight />
          <ShortcutsDialog />
          <Toasts />
          {isMobile && <ContextMenu />}
        </>
      )}
    </MotionConfig>
  );
}
