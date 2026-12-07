import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { WALLPAPERS, type WallpaperId } from "@/lib/wallpapers";

export type ThemePreference = "light" | "dark" | "system";
export type Magnification = "off" | "subtle" | "expressive";
export type MotionPreference = "system" | "full" | "reduced";
export type FolderColor = "blue" | "graphite" | "lavender" | "rose" | "sage";

export interface IconPosition {
  x: number;
  y: number;
}

interface PreferencesState {
  theme: ThemePreference;
  wallpaper: WallpaperId;
  magnification: Magnification;
  motion: MotionPreference;
  folderColor: FolderColor;
  welcomeSeen: boolean;
  iconPositions: Record<string, IconPosition>;
  unlocked: WallpaperId[];

  setTheme: (t: ThemePreference) => void;
  setWallpaper: (w: WallpaperId) => void;
  setMagnification: (m: Magnification) => void;
  setMotion: (m: MotionPreference) => void;
  setFolderColor: (c: FolderColor) => void;
  setWelcomeSeen: (v: boolean) => void;
  setIconPosition: (id: string, p: IconPosition) => void;
  resetIcons: () => void;
  unlock: (w: WallpaperId) => void;
  reset: () => void;
}

export const PREFERENCES_KEY = "bhoomikaos.preferences";

/** First visit: solid baby pink desktop. */
const defaults = {
  theme: "dark" as ThemePreference,
  wallpaper: "pink" as WallpaperId,
  magnification: "subtle" as Magnification,
  motion: "system" as MotionPreference,
  folderColor: "blue" as FolderColor,
  welcomeSeen: false,
  iconPositions: {} as Record<string, IconPosition>,
  unlocked: [] as WallpaperId[],
};

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      ...defaults,
      setTheme: (theme) => set({ theme }),
      setWallpaper: (wallpaper) => set({ wallpaper }),
      setMagnification: (magnification) => set({ magnification }),
      setMotion: (motion) => set({ motion }),
      setFolderColor: (folderColor) => set({ folderColor }),
      setWelcomeSeen: (welcomeSeen) => set({ welcomeSeen }),
      setIconPosition: (id, p) => set((s) => ({ iconPositions: { ...s.iconPositions, [id]: p } })),
      resetIcons: () => set({ iconPositions: {} }),
      unlock: (w) => set((s) => (s.unlocked.includes(w) ? s : { unlocked: [...s.unlocked, w] })),
      reset: () => set({ ...defaults, welcomeSeen: true }),
    }),
    {
      name: PREFERENCES_KEY,
      version: 5,
      storage: createJSONStorage(() => localStorage),
      // v1 → v2: new wallpaper set and desktop grid; drop stale ids and positions.
      migrate: (persisted, version) => {
        const s = (persisted ?? {}) as Partial<PreferencesState>;
        // v3/v4 → v5: solid baby pink becomes the default wallpaper.
        if (version === 3 || version === 4) return { ...defaults, ...s, wallpaper: defaults.wallpaper } as PreferencesState;
        // v2 → v4: new default look (dark). Keep everything else.
        if (version === 2) return { ...defaults, ...s, wallpaper: defaults.wallpaper, theme: defaults.theme } as PreferencesState;
        if (version < 2) {
          const valid = WALLPAPERS.some((w) => w.id === s.wallpaper);
          return { ...defaults, ...s, wallpaper: valid ? s.wallpaper : defaults.wallpaper, iconPositions: {}, unlocked: [] } as PreferencesState;
        }
        return s as PreferencesState;
      },
    },
  ),
);
