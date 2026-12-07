"use client";

import { motion } from "framer-motion";
import { createContext, useContext, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { APPS, type AppId, type WindowChrome } from "@/lib/apps";
import { SPRING_WINDOW } from "@/lib/motion";
import { MENU_BAR_HEIGHT, useWindows, type Bounds, type WindowState } from "@/store/windows";
import { cx } from "@/components/ui/primitives";
import { useReducedMotion } from "@/hooks/useEnvironment";

/** Height of the unified toolbar that apps draw under the traffic lights. */
export const TOOLBAR_HEIGHT = 52;
export const TITLEBAR_HEIGHT = 38;

interface WindowCtx {
  id: AppId | null;
  focused: boolean;
  chrome: WindowChrome;
  /** True in the mobile full-screen shell (no traffic lights, no dragging). */
  compact: boolean;
}

const WindowContext = createContext<WindowCtx>({ id: null, focused: true, chrome: "titlebar", compact: false });
export const useWindowContext = () => useContext(WindowContext);
export const WindowContextProvider = WindowContext.Provider;

type Edge = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

const EDGES: { edge: Edge; cls: string; cursor: string }[] = [
  { edge: "n", cls: "top-0 left-4 right-4 h-1", cursor: "ns-resize" },
  { edge: "s", cls: "bottom-0 left-4 right-4 h-1.5", cursor: "ns-resize" },
  { edge: "e", cls: "right-0 top-4 bottom-4 w-1.5", cursor: "ew-resize" },
  { edge: "w", cls: "left-0 top-4 bottom-4 w-1.5", cursor: "ew-resize" },
  { edge: "ne", cls: "right-0 top-0 h-3 w-3", cursor: "nesw-resize" },
  { edge: "nw", cls: "left-0 top-0 h-2 w-2", cursor: "nwse-resize" },
  { edge: "se", cls: "right-0 bottom-0 h-4 w-4", cursor: "nwse-resize" },
  { edge: "sw", cls: "left-0 bottom-0 h-4 w-4", cursor: "nesw-resize" },
];

const INTERACTIVE = "button, a, input, textarea, select, label, [role=button], [role=tab], [role=option], [role=radio], [data-no-drag]";

export function TrafficLights({
  focused,
  title,
  maximized,
  onClose,
  onMinimize,
  onZoom,
}: {
  focused: boolean;
  title: string;
  maximized: boolean;
  onClose: () => void;
  onMinimize: () => void;
  onZoom: () => void;
}) {
  const lights = [
    { label: `Close ${title}`, color: "#ff5f57", edge: "#e0443e", glyph: <path d="M2 2l4 4M6 2L2 6" stroke="#4d0000" strokeWidth="1.1" />, on: onClose },
    { label: `Minimise ${title}`, color: "#febc2e", edge: "#dea123", glyph: <path d="M1.5 4h5" stroke="#5a3a00" strokeWidth="1.2" />, on: onMinimize },
    {
      label: maximized ? `Restore ${title}` : `Zoom ${title}`,
      color: "#28c840",
      edge: "#1aab29",
      glyph: <path d="M2 2h3L2 5zM6 6H3l3-3z" fill="#004d00" />,
      on: onZoom,
    },
  ];
  return (
    <div className="group/lights flex items-center gap-2" data-no-drag>
      {lights.map((l) => (
        <button
          key={l.label}
          type="button"
          aria-label={l.label}
          onClick={(e) => {
            e.stopPropagation();
            l.on();
          }}
          onPointerDown={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
          className="relative flex h-3 w-3 items-center justify-center rounded-full focus-visible:rounded-full"
          style={
            focused
              ? { background: l.color, boxShadow: `inset 0 0 0 0.5px ${l.edge}` }
              : { background: "var(--lights-inactive, #d4d3d8)", boxShadow: "inset 0 0 0 0.5px rgba(0,0,0,0.12)" }
          }
        >
          <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true" className="opacity-0 group-hover/lights:opacity-100" style={focused ? undefined : { display: "none" }}>
            {l.glyph}
          </svg>
        </button>
      ))}
    </div>
  );
}

export function WindowFrame({ win, children }: { win: WindowState; children: ReactNode }) {
  const app = APPS[win.id];
  const focusedId = useWindows((s) => s.focusedId);
  const viewport = useWindows((s) => s.viewport);
  const { focus, close, minimize, toggleMaximize, setBounds, moveBy, resizeBy } = useWindows.getState();
  const reduced = useReducedMotion();
  const [interacting, setInteracting] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const isFocused = focusedId === win.id;
  const chrome = app.chrome;

  useEffect(() => {
    if (isFocused && !win.minimized && ref.current && !ref.current.contains(document.activeElement)) {
      ref.current.focus({ preventScroll: true });
    }
  }, [isFocused, win.minimized, win.payload.nonce]);

  const startPointer = (e: PointerEvent, mode: "move" | Edge) => {
    if (e.button !== 0) return;
    if (mode === "move") {
      const target = e.target as HTMLElement;
      if (!target.closest("[data-drag-region]")) return;
      if (target.closest(INTERACTIVE)) return;
    }
    e.preventDefault();
    focus(win.id);
    const start = { x: e.clientX, y: e.clientY };
    const origin: Bounds = { ...win.bounds };
    const min = app.minSize;
    let frame = 0;
    let started = false;
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);

    const onMove = (ev: globalThis.PointerEvent) => {
      const dx = ev.clientX - start.x;
      const dy = ev.clientY - start.y;
      if (!started) {
        if (Math.hypot(dx, dy) < 3) return;
        started = true;
        setInteracting(true);
      }
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (mode === "move") {
          setBounds(win.id, { ...origin, x: origin.x + dx, y: origin.y + dy });
          return;
        }
        const b = { ...origin };
        if (mode.includes("e")) b.w = Math.max(min.w, origin.w + dx);
        if (mode.includes("s")) b.h = Math.max(min.h, origin.h + dy);
        // Left/top edges: clamp the moving edge first, then size from the fixed opposite edge.
        if (mode.includes("w")) {
          const right = origin.x + origin.w;
          b.x = Math.min(Math.max(origin.x + dx, 8), right - min.w);
          b.w = right - b.x;
        }
        if (mode.includes("n")) {
          const bottom = origin.y + origin.h;
          b.y = Math.min(Math.max(origin.y + dy, MENU_BAR_HEIGHT + 4), bottom - min.h);
          b.h = bottom - b.y;
        }
        setBounds(win.id, b);
      });
    };
    const onUp = () => {
      cancelAnimationFrame(frame);
      setInteracting(false);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
  };

  const onHandleKey = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 64 : 16;
    const map: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const d = map[e.key];
    if (d) {
      e.preventDefault();
      if (e.altKey) resizeBy(win.id, d[0], d[1]);
      else moveBy(win.id, d[0], d[1]);
    } else if (e.key === "Enter") {
      e.preventDefault();
      toggleMaximize(win.id);
    }
  };

  const onDoubleClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest(INTERACTIVE)) return;
    if (chrome === "titlebar" || target.closest("[data-drag-region]")) toggleMaximize(win.id);
  };

  const { x, y, w, h } = win.bounds;

  // Minimise toward this app's dock icon (genie-lite: scale + travel).
  let minTarget = { x: 0, y: Math.max(0, viewport.h - y - h / 2) };
  if (win.minimized && typeof document !== "undefined") {
    const icon = document.querySelector(`[data-dock-app="${win.id}"]`)?.getBoundingClientRect();
    if (icon) minTarget = { x: icon.left + icon.width / 2 - (x + w / 2), y: icon.top + icon.height / 2 - (y + h / 2) };
  }

  const lights = (
    <TrafficLights
      focused={isFocused}
      title={app.title}
      maximized={win.maximized}
      onClose={() => close(win.id)}
      onMinimize={() => minimize(win.id)}
      onZoom={() => toggleMaximize(win.id)}
    />
  );

  return (
    <motion.div
      ref={ref}
      role="dialog"
      aria-label={app.title}
      aria-hidden={win.minimized || undefined}
      tabIndex={-1}
      onPointerDownCapture={() => focus(win.id)}
      onFocusCapture={() => !isFocused && focus(win.id)}
      onPointerDown={(e) => startPointer(e, "move")}
      onDoubleClick={onDoubleClick}
      data-window={win.id}
      data-focused={isFocused || undefined}
      className={cx(
        "absolute flex flex-col overflow-hidden rounded-[11px] bg-window text-ink outline-none",
        !interacting && "window-bounds-animate",
        win.minimized && "pointer-events-none",
      )}
      style={{
        left: x,
        top: y,
        width: w,
        height: h,
        zIndex: win.z,
        boxShadow: `${isFocused ? "var(--shadow-window)" : "var(--shadow-window-inactive)"}, var(--window-highlight)`,
        transformOrigin: "50% 50%",
      }}
      initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
      animate={
        win.minimized
          ? reduced
            ? { opacity: 0, transitionEnd: { visibility: "hidden" } }
            : { opacity: 0, scaleX: 0.12, scaleY: 0.06, x: minTarget.x, y: minTarget.y, transitionEnd: { visibility: "hidden" } }
          : { opacity: 1, scale: 1, scaleX: 1, scaleY: 1, x: 0, y: 0, visibility: "visible" }
      }
      exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94, transition: { duration: 0.16, ease: [0.4, 0, 1, 1] } }}
      transition={reduced ? { duration: 0.12 } : win.minimized ? { duration: 0.38, ease: [0.5, 0, 0.2, 1] } : SPRING_WINDOW}
    >
      <WindowContextProvider value={{ id: win.id, focused: isFocused, chrome, compact: false }}>
        {chrome === "titlebar" ? (
          <div
            data-drag-region
            className={cx(
              "relative flex shrink-0 select-none items-center border-b border-line px-3",
              isFocused ? "bg-[var(--titlebar)]" : "bg-[var(--titlebar-inactive)]",
            )}
            style={{ height: TITLEBAR_HEIGHT }}
          >
            <div className="relative z-10">{lights}</div>
            <div className={cx("pointer-events-none absolute inset-x-24 truncate text-center text-[13px] font-semibold", isFocused ? "text-ink" : "text-faint")}>
              {win.id === "preview" && win.payload.doc ? win.payload.doc.title : app.title}
            </div>
          </div>
        ) : (
          <div className="absolute left-[18px] z-30" style={{ top: chrome === "unified" ? TOOLBAR_HEIGHT / 2 - 6 : chrome === "ide" ? 11.5 : 16 }}>
            {lights}
          </div>
        )}
        {chrome === "transparent" && <div data-drag-region className="absolute inset-x-0 top-0 z-20 h-10" />}

        {/* Keyboard handle: Tab to it, then arrows move, Alt+arrows resize, Enter zooms. */}
        <button
          type="button"
          onKeyDown={onHandleKey}
          aria-label={`${app.title} window. Arrow keys move, Alt plus arrow keys resize, Enter zooms.`}
          className="absolute left-1/2 top-1 z-30 h-7 w-24 -translate-x-1/2 rounded-md opacity-0 focus-visible:opacity-100"
        />

        <div className="relative min-h-0 flex-1">{children}</div>

        {!win.maximized &&
          EDGES.map(({ edge, cls, cursor }) => (
            <div
              key={edge}
              aria-hidden="true"
              className={cx("absolute z-40", cls)}
              style={{ cursor }}
              onPointerDown={(e) => {
                e.stopPropagation();
                startPointer(e, edge);
              }}
            />
          ))}
      </WindowContextProvider>
    </motion.div>
  );
}
