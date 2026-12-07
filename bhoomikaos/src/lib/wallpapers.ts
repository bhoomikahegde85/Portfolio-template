/**
 * Wallpaper configuration. Wallpapers are original vector artwork rendered by
 * `components/desktop/Wallpaper.tsx` (no image requests), or local images.
 *
 * To use your own image: put it in /public/wallpapers/ and add
 *   { id: "my-photo", name: "My Photo", kind: "image", image: { light: "/wallpapers/my-photo.jpg" } }
 * (and add the id to `WallpaperId`). Only use images you have the right to use.
 */

export type WallpaperId = "pink" | "earth" | "lavender-flow" | "midnight" | "soft-blush" | "landscape" | "aurora";

/** Six gradient bands, back to front, plus sky and glow. */
export interface FlowPalette {
  sky: [string, string];
  glow: string;
  glowOpacity: number;
  bands: [string, string][];
  shadow: string;
  shadowOpacity: number;
  highlightOpacity: number;
}

export interface LandscapePalette {
  sky: [string, string, string];
  sun: string;
  sunGlow: string;
  ridges: string[];
  haze: string;
}

export type Wallpaper =
  | { id: WallpaperId; name: string; kind: "solid"; color: string; hidden?: boolean }
  | { id: WallpaperId; name: string; kind: "space"; dark: true; hidden?: boolean }
  | { id: WallpaperId; name: string; kind: "flow"; light: FlowPalette; dark: FlowPalette; hidden?: boolean }
  | { id: WallpaperId; name: string; kind: "landscape"; light: LandscapePalette; dark: LandscapePalette; hidden?: boolean }
  | { id: WallpaperId; name: string; kind: "image"; image: { light: string; dark?: string }; position?: string; hidden?: boolean };

export const WALLPAPERS: Wallpaper[] = [
  /* Solid baby pink, the default. Change `color` to retint the desktop. */
  { id: "pink", name: "Baby Pink", kind: "solid", color: "#F8C8D4" },
  /* Earth's limb from orbit: black space, blue atmosphere, cloud tops. Always dark. */
  { id: "earth", name: "Blue Horizon", kind: "space", dark: true },
  {
    id: "lavender-flow",
    name: "Lavender Flow",
    kind: "flow",
    light: {
      sky: ["#eee8fb", "#f8eff3"],
      glow: "#ffffff",
      glowOpacity: 0.75,
      bands: [
        ["#d3dcfc", "#a7b6f1"],
        ["#f7e4eb", "#e6bfd2"],
        ["#e2d8fb", "#b4a3ec"],
        ["#f5d9e5", "#d8a5c2"],
        ["#cdd8f6", "#8fa5e4"],
        ["#faefe1", "#ecd0b4"],
      ],
      shadow: "#4b3a86",
      shadowOpacity: 0.22,
      highlightOpacity: 0.65,
    },
    dark: {
      sky: ["#15122a", "#1f172b"],
      glow: "#8b7cf0",
      glowOpacity: 0.18,
      bands: [
        ["#33408a", "#1b2252"],
        ["#53304f", "#2a1830"],
        ["#4d3f93", "#271f5a"],
        ["#73406b", "#391f40"],
        ["#2f4b8d", "#182756"],
        ["#56443f", "#2b2023"],
      ],
      shadow: "#000000",
      shadowOpacity: 0.45,
      highlightOpacity: 0.18,
    },
  },
  {
    id: "midnight",
    name: "Midnight",
    kind: "flow",
    light: {
      sky: ["#141a4a", "#2a1a5c"],
      glow: "#b59cff",
      glowOpacity: 0.28,
      bands: [
        ["#3550c4", "#1a2777"],
        ["#7a3fb0", "#3a1d6e"],
        ["#4b3cc4", "#24197a"],
        ["#a24cb2", "#4e2172"],
        ["#2c66d6", "#163a8a"],
        ["#e07aa6", "#8a3a74"],
      ],
      shadow: "#05051a",
      shadowOpacity: 0.45,
      highlightOpacity: 0.35,
    },
    dark: {
      sky: ["#0a0d26", "#170f33"],
      glow: "#8f78ff",
      glowOpacity: 0.2,
      bands: [
        ["#283a9c", "#121a55"],
        ["#5b2a86", "#26134a"],
        ["#3a2f9c", "#1a1458"],
        ["#7d3a9a", "#351a56"],
        ["#1f4fb0", "#102664"],
        ["#b9588a", "#5a264e"],
      ],
      shadow: "#000000",
      shadowOpacity: 0.55,
      highlightOpacity: 0.25,
    },
  },
  {
    id: "soft-blush",
    name: "Soft Blush",
    kind: "flow",
    light: {
      sky: ["#fbf0ee", "#f4ebe6"],
      glow: "#ffffff",
      glowOpacity: 0.8,
      bands: [
        ["#f5d6dc", "#e6b2bf"],
        ["#fde9dc", "#f1c8b2"],
        ["#f1d4e5", "#d8a6c6"],
        ["#fbe4d8", "#eebda7"],
        ["#e9daf4", "#c8b0e2"],
        ["#fff4e6", "#f3dbc2"],
      ],
      shadow: "#7a3a52",
      shadowOpacity: 0.18,
      highlightOpacity: 0.7,
    },
    dark: {
      sky: ["#221519", "#1d1520"],
      glow: "#f0a0b8",
      glowOpacity: 0.12,
      bands: [
        ["#6a3646", "#371b26"],
        ["#6e4334", "#38221b"],
        ["#663a5c", "#331d31"],
        ["#7a4a3c", "#3d241e"],
        ["#4f3d6e", "#281f3c"],
        ["#5e4a3a", "#2e241c"],
      ],
      shadow: "#000000",
      shadowOpacity: 0.45,
      highlightOpacity: 0.16,
    },
  },
  {
    id: "landscape",
    name: "Landscape",
    kind: "landscape",
    light: {
      sky: ["#c9c3f0", "#ecdcf0", "#fbe9e2"],
      sun: "#fff6ec",
      sunGlow: "#ffe3d2",
      ridges: ["#dcd0f0", "#c6b6e6", "#ac9ad9", "#9280c8", "#7462ad", "#574a8c"],
      haze: "#f6e9ef",
    },
    dark: {
      sky: ["#0d0f2a", "#211b45", "#3a2850"],
      sun: "#f3eefe",
      sunGlow: "#7d6fc4",
      ridges: ["#3a3168", "#30285a", "#271f4c", "#1f183f", "#181232", "#110c25"],
      haze: "#3d3160",
    },
  },
  {
    id: "aurora",
    name: "Aurora",
    kind: "flow",
    hidden: true,
    light: {
      sky: ["#e7f3f0", "#efeaf8"],
      glow: "#ffffff",
      glowOpacity: 0.7,
      bands: [
        ["#c9eee0", "#8fd3bd"],
        ["#dcd5fb", "#ab9ff0"],
        ["#bfe6f2", "#7cc3df"],
        ["#e9d6f6", "#c3a1e6"],
        ["#c4ecd7", "#82c9a5"],
        ["#f3f0e2", "#dcd3b5"],
      ],
      shadow: "#1f4b48",
      shadowOpacity: 0.2,
      highlightOpacity: 0.65,
    },
    dark: {
      sky: ["#081a1c", "#140f2a"],
      glow: "#5fe0c0",
      glowOpacity: 0.16,
      bands: [
        ["#1b5a52", "#0d2e2a"],
        ["#3c3586", "#1d1948"],
        ["#1a4f6c", "#0c2738"],
        ["#55337c", "#2a183f"],
        ["#1f6a4c", "#0e3424"],
        ["#3d3a2a", "#1e1c14"],
      ],
      shadow: "#000000",
      shadowOpacity: 0.5,
      highlightOpacity: 0.18,
    },
  },
];

/** Wallpapers that are dark in both appearances (menu bar and dock adapt). */
export const isDarkWallpaper = (id: string) => id === "earth" || id === "midnight";

/** Mid-tone photos: keep light chrome, but desktop labels go white. */
export const wantsLightLabels = (id: string) => isDarkWallpaper(id);

export const getWallpaper = (id: string): Wallpaper => WALLPAPERS.find((w) => w.id === id) ?? WALLPAPERS[0];
