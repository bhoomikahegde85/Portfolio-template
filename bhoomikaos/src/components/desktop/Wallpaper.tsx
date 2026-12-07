"use client";

import { AnimatePresence, motion } from "framer-motion";
import { memo } from "react";
import { getWallpaper, type FlowPalette, type LandscapePalette, type Wallpaper as WallpaperSpec } from "@/lib/wallpapers";

/**
 * Original vector wallpapers. "Flow" layers six curved ribbons with soft
 * shadows and edge highlights for depth; "Landscape" layers hazy ridges
 * under a gradient sky. Rendered once as SVG, scaled with `slice` so it
 * always fills the viewport without stretching.
 */

interface Band {
  curve: string;
  close: string;
  /** Shadow direction: bands hanging from the top cast downward. */
  fromTop?: boolean;
  dir: [number, number, number, number];
}

const BANDS: Band[] = [
  { curve: "M420 0 C540 160 800 230 1040 262 C1260 292 1420 460 1600 560", close: " V0Z", fromTop: true, dir: [0, 0, 1, 1] },
  { curve: "M0 340 C90 322 200 300 300 262 C460 200 600 110 700 0", close: " H0Z", fromTop: true, dir: [1, 0, 0, 1] },
  { curve: "M0 300 C220 250 420 330 600 460 C800 600 1040 560 1240 420 C1380 320 1500 300 1600 320", close: " V1000 H0Z", dir: [0, 0, 1, 0.6] },
  { curve: "M0 480 C200 430 380 510 560 620 C760 740 1020 730 1220 610 C1380 510 1500 490 1600 510", close: " V1000 H0Z", dir: [0, 0, 1, 0.5] },
  { curve: "M0 650 C240 590 430 670 630 770 C830 870 1070 860 1270 770 C1430 700 1520 690 1600 700", close: " V1000 H0Z", dir: [1, 0, 0, 0.8] },
  { curve: "M0 820 C260 780 480 840 700 915 C900 985 1180 975 1400 915 C1500 888 1560 884 1600 886", close: " V1000 H0Z", dir: [0, 0, 1, 0] },
];

// Draw order: top swooshes behind, then bottom ribbons back-to-front.
const ORDER = [0, 1, 2, 3, 4, 5];

function FlowArt({ p, k }: { p: FlowPalette; k: string }) {
  const id = (n: string) => `wp-${k}-${n}`;
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={id("sky")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={p.sky[0]} />
          <stop offset="1" stopColor={p.sky[1]} />
        </linearGradient>
        <radialGradient id={id("glow")} cx="0.32" cy="0.22" r="0.6">
          <stop offset="0" stopColor={p.glow} stopOpacity={p.glowOpacity} />
          <stop offset="1" stopColor={p.glow} stopOpacity="0" />
        </radialGradient>
        {p.bands.map((b, i) => (
          <linearGradient key={i} id={id(`b${i}`)} x1={BANDS[i].dir[0]} y1={BANDS[i].dir[1]} x2={BANDS[i].dir[2]} y2={BANDS[i].dir[3]}>
            <stop offset="0" stopColor={b[0]} />
            <stop offset="1" stopColor={b[1]} />
          </linearGradient>
        ))}
        <filter id={id("shUp")} x="-10%" y="-30%" width="120%" height="160%">
          <feDropShadow dx="0" dy="-14" stdDeviation="26" floodColor={p.shadow} floodOpacity={p.shadowOpacity} />
        </filter>
        <filter id={id("shDown")} x="-10%" y="-30%" width="120%" height="160%">
          <feDropShadow dx="0" dy="14" stdDeviation="26" floodColor={p.shadow} floodOpacity={p.shadowOpacity} />
        </filter>
        <filter id={id("soft")} x="-5%" y="-5%" width="110%" height="110%">
          <feGaussianBlur stdDeviation="3.5" />
        </filter>
        <radialGradient id={id("vignette")} cx="0.5" cy="0.5" r="0.75">
          <stop offset="0.6" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.14" />
        </radialGradient>
      </defs>
      <rect width="1600" height="1000" fill={`url(#${id("sky")})`} />
      <rect width="1600" height="1000" fill={`url(#${id("glow")})`} />
      {ORDER.map((i) => {
        const b = BANDS[i];
        return (
          <g key={i}>
            <path d={b.curve + b.close} fill={`url(#${id(`b${i}`)})`} filter={`url(#${id(b.fromTop ? "shDown" : "shUp")})`} />
            <path d={b.curve} fill="none" stroke="#fff" strokeOpacity={p.highlightOpacity} strokeWidth="7" filter={`url(#${id("soft")})`} />
            <path d={b.curve} fill="none" stroke="#fff" strokeOpacity={p.highlightOpacity * 0.8} strokeWidth="1.2" />
          </g>
        );
      })}
      <rect width="1600" height="1000" fill={`url(#${id("vignette")})`} />
    </svg>
  );
}

/** Deterministic ridge lines (x, y) — smoothed with quadratic midpoints. */
const RIDGES: [number, number][][] = [
  [[0, 520], [180, 470], [360, 500], [520, 430], [700, 480], [900, 410], [1080, 470], [1260, 430], [1440, 470], [1600, 440]],
  [[0, 590], [200, 540], [380, 575], [560, 515], [760, 560], [940, 520], [1120, 570], [1320, 520], [1480, 555], [1600, 530]],
  [[0, 660], [160, 625], [340, 655], [540, 600], [720, 650], [900, 615], [1100, 665], [1300, 610], [1460, 645], [1600, 620]],
  [[0, 740], [220, 700], [420, 735], [620, 690], [820, 740], [1000, 705], [1200, 750], [1400, 700], [1600, 735]],
  [[0, 830], [240, 790], [460, 830], [700, 795], [940, 840], [1160, 800], [1380, 845], [1600, 805]],
  [[0, 930], [300, 890], [600, 925], [900, 895], [1200, 935], [1600, 900]],
];

function ridgePath(pts: [number, number][]) {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const mx = (x0 + x1) / 2;
    const my = (y0 + y1) / 2;
    d += ` Q${x0} ${y0} ${mx} ${my}`;
    if (i === pts.length - 1) d += ` T${x1} ${y1}`;
  }
  return `${d} V1000 H0Z`;
}

const RIDGE_PATHS = RIDGES.map(ridgePath);

function LandscapeArt({ p, k }: { p: LandscapePalette; k: string }) {
  const id = (n: string) => `wp-${k}-${n}`;
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={id("sky")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.sky[0]} />
          <stop offset="0.55" stopColor={p.sky[1]} />
          <stop offset="1" stopColor={p.sky[2]} />
        </linearGradient>
        <radialGradient id={id("sun")} cx="0.64" cy="0.4" r="0.35">
          <stop offset="0" stopColor={p.sunGlow} stopOpacity="0.95" />
          <stop offset="1" stopColor={p.sunGlow} stopOpacity="0" />
        </radialGradient>
        {p.ridges.map((c, i) => (
          <linearGradient key={i} id={id(`r${i}`)} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={c} />
            <stop offset="1" stopColor={p.ridges[Math.min(i + 1, p.ridges.length - 1)]} />
          </linearGradient>
        ))}
        <linearGradient id={id("haze")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.haze} stopOpacity="0" />
          <stop offset="1" stopColor={p.haze} stopOpacity="0.55" />
        </linearGradient>
      </defs>
      <rect width="1600" height="1000" fill={`url(#${id("sky")})`} />
      <rect width="1600" height="1000" fill={`url(#${id("sun")})`} />
      <circle cx="1024" cy="400" r="62" fill={p.sun} opacity="0.95" />
      {RIDGE_PATHS.map((d, i) => (
        <g key={i}>
          <path d={d} fill={`url(#${id(`r${i}`)})`} />
          {/* Atmospheric haze sits between ridges so depth fades smoothly. */}
          {i < 3 ? <path d={d} fill={`url(#${id("haze")})`} opacity={0.5 - i * 0.14} /> : null}
        </g>
      ))}
    </svg>
  );
}

/* ───────────── Blue Horizon: Earth's limb seen from orbit ───────────── */

const EARTH = { cx: 820, r: 3000, top: 250 };
const EARTH_CY = EARTH.top + EARTH.r;

/** Deterministic starfield (seeded LCG) so the sky is identical on every render. */
const STARS = (() => {
  let seed = 42;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const out: { x: number; y: number; r: number; o: number }[] = [];
  while (out.length < 170) {
    const x = rnd() * 1600;
    const y = rnd() * 470;
    const horizon = EARTH_CY - Math.sqrt(EARTH.r ** 2 - (x - EARTH.cx) ** 2);
    if (y > horizon - 25) continue;
    const big = rnd() > 0.93;
    out.push({ x, y, r: big ? 0.9 + rnd() * 0.6 : 0.35 + rnd() * 0.45, o: 0.25 + rnd() * (big ? 0.65 : 0.45) });
  }
  return out;
})();

function SpaceArt({ k }: { k: string }) {
  const id = (n: string) => `wp-${k}-${n}`;
  const { cx, r } = EARTH;
  const cy = EARTH_CY;
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={id("sky")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000000" />
          <stop offset="0.24" stopColor="#01030a" />
          <stop offset="0.3" stopColor="#030a1f" />
          <stop offset="1" stopColor="#000000" />
        </linearGradient>
        {/* Planet body: lit just below the limb, falling into night. */}
        <radialGradient id={id("body")} gradientUnits="userSpaceOnUse" cx="700" cy={EARTH.top} r="1150" gradientTransform={`translate(700 ${EARTH.top}) scale(1 0.34) translate(-700 ${-EARTH.top})`}>
          <stop offset="0" stopColor="#1d4594" />
          <stop offset="0.18" stopColor="#0d2558" />
          <stop offset="0.45" stopColor="#040b1d" />
          <stop offset="1" stopColor="#000000" />
        </radialGradient>
        <clipPath id={id("planet")}>
          <circle cx={cx} cy={cy} r={r} />
        </clipPath>
        {/* Cloud tops: stretched fractal noise, thresholded into wisps. */}
        <filter id={id("clouds")} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.0042 0.019" numOctaves="5" seed="11" />
          <feColorMatrix values="0 0 0 0 0.86  0 0 0 0 0.92  0 0 0 0 1  2.6 0 0 0 -1.25" />
        </filter>
        <radialGradient id={id("lit")} gradientUnits="userSpaceOnUse" cx="640" cy={EARTH.top} r="1000" gradientTransform={`translate(640 ${EARTH.top}) scale(1 0.32) translate(-640 ${-EARTH.top})`}>
          <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.45" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id={id("litMask")} maskUnits="userSpaceOnUse" x="0" y="0" width="1600" height="1000">
          <rect width="1600" height="1000" fill={`url(#${id("lit")})`} />
        </mask>
        {/* Atmosphere is brighter where the sun catches it. */}
        <linearGradient id={id("arc")} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1600" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.4" stopColor="#fff" stopOpacity="1" />
          <stop offset="0.75" stopColor="#fff" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.55" />
        </linearGradient>
        <mask id={id("arcMask")} maskUnits="userSpaceOnUse" x="0" y="0" width="1600" height="1000">
          <rect width="1600" height="1000" fill={`url(#${id("arc")})`} />
        </mask>
        <filter id={id("b40")} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="26" /></filter>
        <filter id={id("b8")} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="6" /></filter>
        <filter id={id("b2")} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.2" /></filter>
      </defs>

      <rect width="1600" height="1000" fill={`url(#${id("sky")})`} />
      <g fill="#dfe8ff">
        {STARS.map((st, i) => (
          <circle key={i} cx={st.x.toFixed(1)} cy={st.y.toFixed(1)} r={st.r.toFixed(2)} opacity={st.o.toFixed(2)} />
        ))}
      </g>

      <g mask={`url(#${id("arcMask")})`}>
        <circle cx={cx} cy={cy} r={r + 22} fill="none" stroke="#2259ff" strokeOpacity="0.45" strokeWidth="60" filter={`url(#${id("b40")})`} />
        <circle cx={cx} cy={cy} r={r + 5} fill="none" stroke="#3b7dff" strokeOpacity="0.85" strokeWidth="13" filter={`url(#${id("b8")})`} />
      </g>

      <circle cx={cx} cy={cy} r={r} fill={`url(#${id("body")})`} />
      <g clipPath={`url(#${id("planet")})`}>
        <rect x="0" y={EARTH.top - 20} width="1600" height="560" filter={`url(#${id("clouds")})`} mask={`url(#${id("litMask")})`} opacity="0.8" />
        <circle cx={cx} cy={cy} r={r - 16} fill="none" stroke="#4d86ff" strokeOpacity="0.4" strokeWidth="34" filter={`url(#${id("b8")})`} />
      </g>

      <g mask={`url(#${id("arcMask")})`}>
        <circle cx={cx} cy={cy} r={r + 1} fill="none" stroke="#a9ceff" strokeOpacity="0.95" strokeWidth="2.4" filter={`url(#${id("b2")})`} />
      </g>
    </svg>
  );
}

const Art = memo(function Art({ w, dark }: { w: WallpaperSpec; dark: boolean }) {
  const k = `${w.id}-${dark ? "d" : "l"}`;
  if (w.kind === "solid") return <div className="absolute inset-0" style={{ background: w.color }} />;
  if (w.kind === "space") return <SpaceArt k={w.id} />;
  if (w.kind === "flow") return <FlowArt p={dark ? w.dark : w.light} k={k} />;
  if (w.kind === "landscape") return <LandscapeArt p={dark ? w.dark : w.light} k={k} />;
  const src = dark && w.image.dark ? w.image.dark : w.image.light;
  // eslint-disable-next-line @next/next/no-img-element -- local wallpaper asset, sized by CSS
  return <img src={src} alt="" className="absolute inset-0 h-full w-full select-none object-cover" style={{ objectPosition: w.position ?? "center" }} draggable={false} decoding="async" fetchPriority="high" />;
});

export const WallpaperView = memo(function WallpaperView({ id, dark, animate = true }: { id: string; dark: boolean; animate?: boolean }) {
  const w = getWallpaper(id);
  const key = w.kind === "space" || w.kind === "solid" ? w.id : `${w.id}-${dark ? "d" : "l"}`;
  if (!animate) return <Art w={w} dark={dark} />;
  return (
    <AnimatePresence initial={false}>
      <motion.div
        key={key}
        className="absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.6, delay: 0.1 } }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      >
        <Art w={w} dark={dark} />
      </motion.div>
    </AnimatePresence>
  );
});

/** Small static preview used in Settings and Control Centre. */
export function WallpaperThumb({ id, dark }: { id: string; dark: boolean }) {
  return (
    <span className="absolute inset-0 overflow-hidden">
      <WallpaperView id={id} dark={dark} animate={false} />
    </span>
  );
}
