import { create } from "zustand";
import type { MenuEntry } from "@/components/ui/MenuList";

/** Transient (non-persisted) UI state for overlays and notifications. */

export interface Toast {
  id: number;
  message: string;
}

interface UIState {
  spotlightOpen: boolean;
  shortcutsOpen: boolean;
  controlCentreOpen: boolean;
  missionControlOpen: boolean;
  launchpadOpen: boolean;
  /** Context menu at a point; without entries the desktop menu is shown. */
  contextMenu: { x: number; y: number; entries?: MenuEntry[] } | null;
  toasts: Toast[];

  setSpotlight: (open: boolean) => void;
  toggleSpotlight: () => void;
  setShortcuts: (open: boolean) => void;
  setControlCentre: (open: boolean) => void;
  setMissionControl: (open: boolean) => void;
  setLaunchpad: (open: boolean) => void;
  openContextMenu: (x: number, y: number, entries?: MenuEntry[]) => void;
  closeContextMenu: () => void;
  notify: (message: string) => void;
  dismissToast: (id: number) => void;
}

let toastId = 0;

const closedOverlays = { spotlightOpen: false, controlCentreOpen: false, missionControlOpen: false, launchpadOpen: false, contextMenu: null };

export const useUI = create<UIState>((set, get) => ({
  ...closedOverlays,
  shortcutsOpen: false,
  toasts: [],

  setSpotlight: (open) => set({ ...closedOverlays, spotlightOpen: open }),
  toggleSpotlight: () => set((s) => ({ ...closedOverlays, spotlightOpen: !s.spotlightOpen })),
  setShortcuts: (shortcutsOpen) => set({ shortcutsOpen }),
  setControlCentre: (open) => set({ ...closedOverlays, controlCentreOpen: open }),
  setMissionControl: (open) => set({ ...closedOverlays, missionControlOpen: open }),
  setLaunchpad: (open) => set({ ...closedOverlays, launchpadOpen: open }),
  openContextMenu: (x, y, entries) => set({ contextMenu: { x, y, entries } }),
  closeContextMenu: () => set({ contextMenu: null }),
  notify: (message) => {
    const id = ++toastId;
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, message }] }));
    setTimeout(() => get().dismissToast(id), 2600);
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
