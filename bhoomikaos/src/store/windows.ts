import { create } from "zustand";
import { APPS, type AppId } from "@/lib/apps";

/**
 * Centralised window manager.
 *
 * One window per application (macOS-style). Every app, the dock, Spotlight,
 * Finder, the terminal and keyboard shortcuts go through these actions — no
 * component keeps its own window state.
 */

export const MENU_BAR_HEIGHT = 26;
export const DOCK_RESERVE = 90;
const EDGE = 8;

export interface Bounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Optional data an app receives when opened, e.g. which item to focus. */
export interface WindowPayload {
  focus?: string;
  path?: string[];
  doc?: { title: string; href: string };
  /** Changes on every open() so apps can react to repeated requests. */
  nonce?: number;
}

export interface WindowState {
  id: AppId;
  bounds: Bounds;
  z: number;
  minimized: boolean;
  maximized: boolean;
  /** Bounds before maximising, restored on un-maximise. */
  restore?: Bounds;
  payload: WindowPayload;
  openedAt: number;
}

export interface Viewport {
  w: number;
  h: number;
}

interface WindowStore {
  windows: Partial<Record<AppId, WindowState>>;
  zCounter: number;
  focusedId: AppId | null;
  viewport: Viewport;
  openCount: number;

  setViewport: (v: Viewport) => void;
  open: (id: AppId, payload?: Omit<WindowPayload, "nonce">) => void;
  close: (id: AppId) => void;
  focus: (id: AppId) => void;
  minimize: (id: AppId) => void;
  toggleMaximize: (id: AppId) => void;
  setBounds: (id: AppId, bounds: Bounds) => void;
  moveBy: (id: AppId, dx: number, dy: number) => void;
  resizeBy: (id: AppId, dw: number, dh: number) => void;
  minimizeAll: () => void;
  restoreAll: () => void;
  closeAll: () => void;
  cycleFocus: (direction?: 1 | -1) => void;
}

/** Usable desktop area between the menu bar and the dock. */
export function desktopArea(v: Viewport): Bounds {
  return {
    x: 0,
    y: MENU_BAR_HEIGHT,
    w: v.w,
    h: Math.max(200, v.h - MENU_BAR_HEIGHT - DOCK_RESERVE),
  };
}

/** Keep a window fully sized within the viewport and its title bar reachable. */
export function clampBounds(b: Bounds, v: Viewport, min = { w: 280, h: 200 }): Bounds {
  const area = desktopArea(v);
  const w = Math.round(Math.min(Math.max(b.w, min.w), area.w - EDGE * 2));
  const h = Math.round(Math.min(Math.max(b.h, min.h), area.h - EDGE));
  const x = Math.round(Math.min(Math.max(b.x, EDGE), area.w - w - EDGE));
  const y = Math.round(Math.min(Math.max(b.y, area.y + EDGE / 2), area.y + area.h - h));
  return { x, y, w, h };
}

export function maximizedBounds(v: Viewport): Bounds {
  const area = desktopArea(v);
  return { x: EDGE, y: area.y + EDGE / 2, w: area.w - EDGE * 2, h: area.h - EDGE / 2 };
}

/** Initial placement: centred, then cascaded so new windows don't stack exactly. */
export function initialBounds(id: AppId, v: Viewport, index: number): Bounds {
  const area = desktopArea(v);
  const { w, h } = APPS[id].size;
  const cascade = (index % 6) * 26;
  const shift = APPS[id].placement === "left-of-center" ? -Math.min(140, area.w * 0.08) : -40;
  const x = (area.w - Math.min(w, area.w)) / 2 + shift + cascade;
  const y = area.y + Math.max(16, (area.h - Math.min(h, area.h)) / 2 - 30) + cascade;
  return clampBounds({ x, y, w, h }, v, APPS[id].minSize);
}

const visibleSorted = (windows: WindowStore["windows"]) =>
  (Object.values(windows) as WindowState[])
    .filter((w) => !w.minimized)
    .sort((a, b) => b.z - a.z);

export const useWindows = create<WindowStore>((set, get) => ({
  windows: {},
  zCounter: 10,
  focusedId: null,
  viewport: { w: 1440, h: 900 },
  openCount: 0,

  setViewport: (viewport) =>
    set((s) => {
      const windows = { ...s.windows };
      for (const w of Object.values(windows) as WindowState[]) {
        windows[w.id] = {
          ...w,
          bounds: w.maximized
            ? maximizedBounds(viewport)
            : clampBounds(w.bounds, viewport, APPS[w.id].minSize),
        };
      }
      return { viewport, windows };
    }),

  open: (id, payload = {}) =>
    set((s) => {
      const z = s.zCounter + 1;
      const existing = s.windows[id];
      const nextPayload: WindowPayload = { ...payload, nonce: z };
      if (existing) {
        return {
          zCounter: z,
          focusedId: id,
          windows: {
            ...s.windows,
            [id]: { ...existing, z, minimized: false, payload: nextPayload },
          },
        };
      }
      return {
        zCounter: z,
        focusedId: id,
        openCount: s.openCount + 1,
        windows: {
          ...s.windows,
          [id]: {
            id,
            bounds: initialBounds(id, s.viewport, s.openCount),
            z,
            minimized: false,
            maximized: false,
            payload: nextPayload,
            openedAt: z,
          },
        },
      };
    }),

  close: (id) =>
    set((s) => {
      const windows = { ...s.windows };
      delete windows[id];
      const next = visibleSorted(windows)[0];
      return { windows, focusedId: next ? next.id : null };
    }),

  focus: (id) =>
    set((s) => {
      const w = s.windows[id];
      if (!w) return s;
      if (s.focusedId === id && w.z === s.zCounter && !w.minimized) return s;
      const z = s.zCounter + 1;
      return { zCounter: z, focusedId: id, windows: { ...s.windows, [id]: { ...w, z, minimized: false } } };
    }),

  minimize: (id) =>
    set((s) => {
      const w = s.windows[id];
      if (!w) return s;
      const windows = { ...s.windows, [id]: { ...w, minimized: true } };
      const next = visibleSorted(windows)[0];
      return { windows, focusedId: next ? next.id : null };
    }),

  toggleMaximize: (id) =>
    set((s) => {
      const w = s.windows[id];
      if (!w) return s;
      const z = s.zCounter + 1;
      const next: WindowState = w.maximized
        ? {
            ...w,
            maximized: false,
            bounds: clampBounds(w.restore ?? initialBounds(id, s.viewport, 0), s.viewport, APPS[id].minSize),
            restore: undefined,
            z,
          }
        : { ...w, maximized: true, restore: w.bounds, bounds: maximizedBounds(s.viewport), z };
      return { zCounter: z, focusedId: id, windows: { ...s.windows, [id]: next } };
    }),

  setBounds: (id, bounds) =>
    set((s) => {
      const w = s.windows[id];
      if (!w) return s;
      return {
        windows: {
          ...s.windows,
          [id]: { ...w, maximized: false, bounds: clampBounds(bounds, s.viewport, APPS[id].minSize) },
        },
      };
    }),

  moveBy: (id, dx, dy) => {
    const w = get().windows[id];
    if (!w) return;
    get().setBounds(id, { ...w.bounds, x: w.bounds.x + dx, y: w.bounds.y + dy });
  },

  resizeBy: (id, dw, dh) => {
    const w = get().windows[id];
    if (!w) return;
    get().setBounds(id, { ...w.bounds, w: w.bounds.w + dw, h: w.bounds.h + dh });
  },

  minimizeAll: () =>
    set((s) => {
      const windows = { ...s.windows };
      for (const w of Object.values(windows) as WindowState[]) windows[w.id] = { ...w, minimized: true };
      return { windows, focusedId: null };
    }),

  restoreAll: () =>
    set((s) => {
      let z = s.zCounter;
      const windows = { ...s.windows };
      const ordered = (Object.values(windows) as WindowState[]).sort((a, b) => a.z - b.z);
      for (const w of ordered) windows[w.id] = { ...w, minimized: false, z: ++z };
      const top = ordered[ordered.length - 1];
      return { windows, zCounter: z, focusedId: top ? top.id : null };
    }),

  closeAll: () => set({ windows: {}, focusedId: null }),

  cycleFocus: (direction = 1) => {
    const s = get();
    const list = (Object.values(s.windows) as WindowState[]).sort((a, b) => a.openedAt - b.openedAt);
    if (list.length === 0) return;
    const idx = list.findIndex((w) => w.id === s.focusedId);
    const next = list[(idx + direction + list.length) % list.length];
    s.focus(next.id);
  },
}));
