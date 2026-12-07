"use client";

import { motion, useAnimationControls, useMotionValue, useSpring, useTransform, type MotionValue } from "framer-motion";
import { useEffect, useRef, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { APPS, DOCK_APPS, type AppId } from "@/lib/apps";
import { downloadResume, openFinderAt, openResume } from "@/lib/actions";
import { SPRING_DOCK } from "@/lib/motion";
import { usePreferences, type Magnification } from "@/store/preferences";
import { useUI } from "@/store/ui";
import { useWindows, type WindowState } from "@/store/windows";
import { AppIcon, type IconId } from "@/components/icons/AppIcons";
import type { MenuEntry } from "@/components/ui/MenuList";
import { useMediaQuery, useReducedMotion } from "@/hooks/useEnvironment";

/** Dock geometry (desktop). Icons render in a square box; the artwork has native margins. */
export const DOCK_BASE = 54;
const GAP = 5;
const PAD_X = 10;
const PAD_TOP = 9;
const PAD_BOTTOM = 13;
const MAX_SCALE: Record<Magnification, number> = { off: 1, subtle: 1.45, expressive: 1.63 };
const RANGE = 150;

interface ItemProps {
  mouseX: MotionValue<number>;
  base: number;
  max: number;
  label: string;
  running?: boolean;
  dataApp?: string;
  onActivate: () => void;
  onContext?: (e: MouseEvent) => void;
  bounceKey?: number;
  children: ReactNode;
}

function DockItem({ mouseX, base, max, label, running, dataApp, onActivate, onContext, bounceKey, children }: ItemProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotion();
  const controls = useAnimationControls();
  // Distance from the cursor to this icon's centre drives its size, so
  // neighbours grow proportionally (a cosine falloff, like the native dock).
  const distance = useTransform(mouseX, (x) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect || !Number.isFinite(x)) return RANGE + 1;
    return x - (rect.left + rect.width / 2);
  });
  const target = useTransform(distance, (d) => {
    const t = Math.min(1, Math.abs(d) / RANGE);
    return base + (max - base) * (0.5 + 0.5 * Math.cos(t * Math.PI));
  });
  const size = useSpring(target, SPRING_DOCK);

  useEffect(() => {
    if (!bounceKey || reduced) return;
    controls.start({ y: [0, -24, 0, -11, 0, -4, 0], transition: { duration: 1, times: [0, 0.22, 0.44, 0.6, 0.76, 0.88, 1], ease: "easeOut" } });
  }, [bounceKey, controls, reduced]);

  return (
    <li className="group/item relative flex shrink-0 flex-col items-center">
      <span
        role="tooltip"
        className="dock-tooltip pointer-events-none absolute bottom-[calc(100%+12px)] whitespace-nowrap rounded-[7px] px-[10px] py-[4px] text-[13px] leading-[16px] opacity-0 transition-opacity duration-150 group-hover/item:opacity-100 group-has-[:focus-visible]/item:opacity-100"
      >
        {label}
        <span aria-hidden="true" className="dock-tooltip absolute -bottom-[4px] left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 rounded-[1px] !shadow-none" style={{ clipPath: "polygon(100% 0, 100% 100%, 0 100%)" }} />
      </span>
      <motion.button
        ref={ref}
        type="button"
        data-dock-app={dataApp}
        aria-label={running ? `${label} (open)` : label}
        onClick={onActivate}
        onContextMenu={onContext}
        style={{ width: size, height: size }}
        animate={controls}
        className="block origin-bottom rounded-[14px] outline-none active:brightness-[0.82]"
      >
        {children}
      </motion.button>
      <span aria-hidden="true" className="dock-dot absolute -bottom-[8px] h-[5px] w-[5px] rounded-full transition-opacity duration-200" style={{ opacity: running ? 1 : 0 }} />
    </li>
  );
}

function MinimizedTile({ id }: { id: AppId }) {
  return (
    <span className="relative block h-full w-full">
      <span className="absolute inset-[9%] overflow-hidden rounded-[4px] bg-window shadow-[0_0_0_0.5px_rgba(0,0,0,0.3),0_2px_6px_rgba(0,0,0,0.25)]">
        <span className="flex h-[17%] items-center gap-[6%] border-b border-line bg-[var(--titlebar)] px-[8%]">
          <i className="block aspect-square h-[45%] rounded-full bg-[#ff5f57]" />
          <i className="block aspect-square h-[45%] rounded-full bg-[#febc2e]" />
          <i className="block aspect-square h-[45%] rounded-full bg-[#28c840]" />
        </span>
        <span className="m-[10%] block h-[7%] w-[60%] rounded-full bg-[var(--line-strong)]" />
        <span className="mx-[10%] block h-[7%] w-[40%] rounded-full bg-[var(--line)]" />
      </span>
      <span className="absolute -bottom-[2%] -right-[2%] block h-[48%] w-[48%]">
        <AppIcon id={id} size={26} className="h-full w-full" />
      </span>
    </span>
  );
}

export function Dock() {
  const mouseX = useMotionValue(Number.POSITIVE_INFINITY);
  const windows = useWindows((s) => s.windows);
  const viewport = useWindows((s) => s.viewport);
  const magnification = usePreferences((s) => s.magnification);
  const reduced = useReducedMotion();
  const canHover = useMediaQuery("(hover: hover) and (pointer: fine)", true);
  const wm = useWindows.getState();
  const ui = useUI.getState();
  const minimized = (Object.values(windows) as WindowState[]).filter((w) => w.minimized).sort((a, b) => a.openedAt - b.openedAt);

  // Scale the dock down on narrower viewports so it never exceeds ~96vw.
  const count = DOCK_APPS.length + 1 + minimized.length + 2;
  const available = viewport.w * 0.96 - PAD_X * 2 - 12;
  const base = Math.max(34, Math.min(DOCK_BASE, Math.floor((available - GAP * (count - 1)) / count)));
  const max = reduced || !canHover ? base : Math.round(base * MAX_SCALE[magnification]);

  const appMenu =
    (id: AppId) =>
    (e: MouseEvent) => {
      e.preventDefault();
      const w = windows[id];
      const title = APPS[id].title;
      const entries: MenuEntry[] = w
        ? [
            { heading: title },
            { label: "Show Window", onSelect: () => wm.open(id) },
            ...(w.minimized ? [] : ([{ label: "Minimise", onSelect: () => wm.minimize(id) }] as MenuEntry[])),
            { separator: true },
            { label: "Close", onSelect: () => wm.close(id) },
          ]
        : [{ heading: title }, { label: "Open", onSelect: () => wm.open(id) }];
      ui.openContextMenu(e.clientX, e.clientY - 10, entries);
    };

  const docMenu = (entries: MenuEntry[]) => (e: MouseEvent) => {
    e.preventDefault();
    ui.openContextMenu(e.clientX, e.clientY - 10, entries);
  };

  // Left/right arrows move between dock items.
  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const buttons = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>("button"));
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    e.preventDefault();
    buttons[(i + (e.key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length]?.focus();
  };

  const icon = (id: IconId) => <AppIcon id={id} size={DOCK_BASE} className="h-full w-full" />;
  const common = { mouseX, base, max };

  return (
    <nav
      aria-label="Dock"
      className="no-print absolute bottom-[5px] left-1/2 z-[8000] max-w-[96vw] -translate-x-1/2"
      onPointerMove={(e) => e.pointerType === "mouse" && canHover && mouseX.set(e.clientX)}
      onPointerLeave={() => mouseX.set(Number.POSITIVE_INFINITY)}
    >
      <ul
        onKeyDown={onKeyDown}
        className="dock-tray flex items-end rounded-[24px]"
        style={{ gap: GAP, height: base + PAD_TOP + PAD_BOTTOM, padding: `${PAD_TOP}px ${PAD_X}px ${PAD_BOTTOM}px` }}
      >
        <DockItem {...common} label="Finder" dataApp="finder" running={!!windows.finder} bounceKey={windows.finder?.openedAt} onActivate={() => wm.open("finder")} onContext={appMenu("finder")}>
          {icon("finder")}
        </DockItem>
        <DockItem
          {...common}
          label="Launchpad"
          onActivate={() => ui.setLaunchpad(true)}
          onContext={docMenu([{ heading: "Launchpad" }, { label: "Open", onSelect: () => ui.setLaunchpad(true) }])}
        >
          {icon("launchpad")}
        </DockItem>
        {DOCK_APPS.filter((id) => id !== "finder").map((id) => (
          <DockItem
            key={id}
            {...common}
            label={id === "about" ? "About Me" : APPS[id].title}
            dataApp={id}
            running={!!windows[id]}
            bounceKey={windows[id]?.openedAt}
            onActivate={() => wm.open(id)}
            onContext={appMenu(id)}
          >
            {icon(id)}
          </DockItem>
        ))}

        <li aria-hidden="true" className="dock-separator mx-[3px] w-px shrink-0 self-stretch" style={{ marginTop: 2, marginBottom: -4 }} />

        {minimized.map((w) => (
          <DockItem key={`min-${w.id}`} {...common} label={APPS[w.id].title} onActivate={() => wm.open(w.id)} onContext={appMenu(w.id)}>
            <MinimizedTile id={w.id} />
          </DockItem>
        ))}
        <DockItem
          {...common}
          label="Resume.pdf"
          dataApp="preview"
          running={!!windows.preview}
          onActivate={openResume}
          onContext={docMenu([
            { heading: "Resume.pdf" },
            { label: "Open", onSelect: openResume },
            { label: "Download", onSelect: downloadResume },
          ])}
        >
          {icon("resume")}
        </DockItem>
        <DockItem
          {...common}
          label="Publications"
          onActivate={() => openFinderAt("Publications")}
          onContext={docMenu([
            { heading: "Publications" },
            { label: "Open in Finder", onSelect: () => openFinderAt("Publications") },
            { label: "Open Research Lab", onSelect: () => wm.open("research") },
          ])}
        >
          {icon("publications")}
        </DockItem>
      </ul>
    </nav>
  );
}
