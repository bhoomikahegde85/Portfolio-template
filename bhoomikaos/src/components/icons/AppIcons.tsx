"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import type { AppId } from "@/lib/apps";

/**
 * Original, full-colour application icons in the macOS idiom, authored as
 * inline SVG on a 100×100 grid. The body is a true superellipse ("squircle")
 * occupying ~86% of the canvas — the remaining margin holds the drop shadow,
 * exactly like native icon templates. No proprietary artwork is reproduced.
 */

export type IconId = AppId | "launchpad" | "resume" | "recruiter" | "publications";

type G = (name: string) => string;
type Art = (g: G, ctx: { date?: Date }) => { defs?: ReactNode; body: ReactNode; shape?: "squircle" | "custom" };

/** Superellipse |x|^n + |y|^n = 1, n = 5 — the continuous-corner icon shape. */
function squirclePath(cx = 50, cy = 50, r = 43, n = 5, steps = 96) {
  const pts: string[] = [];
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    const x = cx + r * Math.sign(c) * Math.abs(c) ** (2 / n);
    const y = cy + r * Math.sign(s) * Math.abs(s) ** (2 / n);
    pts.push(`${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  return `M${pts.join(" L")}Z`;
}

export const SQUIRCLE = squirclePath();
const SQUIRCLE_INNER = squirclePath(50, 50, 42.4);

function gear(cx: number, cy: number, teeth: number, rOut: number, rIn: number, duty = 0.5) {
  const step = (Math.PI * 2) / teeth;
  const p = (a: number, r: number) => `${(cx + Math.cos(a) * r).toFixed(2)} ${(cy + Math.sin(a) * r).toFixed(2)}`;
  const pts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const half = (step * duty) / 2;
    pts.push(p(a - step / 2, rIn), p(a - half * 1.15, rIn), p(a - half * 0.8, rOut), p(a + half * 0.8, rOut), p(a + half * 1.15, rIn));
  }
  return `M${pts.join(" L")}Z`;
}
const circle = (cx: number, cy: number, r: number) => `M${cx + r} ${cy} A${r} ${r} 0 1 0 ${cx - r} ${cy} A${r} ${r} 0 1 0 ${cx + r} ${cy}Z`;

const OUTER_GEAR = `${gear(50, 50, 44, 35, 31.5, 0.5)} ${circle(50, 50, 27.5)}`;
const INNER_GEAR = `${gear(50, 50, 22, 20, 17, 0.52)} ${circle(50, 50, 14.5)}`;

const lin = (id: string, stops: [number, string, number?][], x2 = 0, y2 = 1, x1 = 0, y1 = 0) => (
  <linearGradient id={id} x1={x1} y1={y1} x2={x2} y2={y2}>
    {stops.map(([o, c, op]) => (
      <stop key={o} offset={o} stopColor={c} stopOpacity={op ?? 1} />
    ))}
  </linearGradient>
);

const ART: Record<IconId, Art> = {
  /* Two-tone file manager: bright blue and porcelain halves joined by an S-curve, with a friendly face. */
  finder: (g) => ({
    defs: (
      <>
        {lin(g("blue"), [[0, "#62bcff"], [1, "#1673f0"]])}
        {lin(g("light"), [[0, "#fbfdff"], [1, "#d5e3f6"]])}
        <clipPath id={g("clip")}>
          <path d={SQUIRCLE} />
        </clipPath>
      </>
    ),
    body: (
      <g clipPath={`url(#${g("clip")})`}>
        <rect width="100" height="100" fill={`url(#${g("blue")})`} />
        <path d="M54 0 C50 18 60 30 56 44 C53 54 44 55 46 66 C48 78 56 86 54 100 H100 V0Z" fill={`url(#${g("light")})`} />
        <path d="M54 0 C50 18 60 30 56 44 C53 54 44 55 46 66 C48 78 56 86 54 100" fill="none" stroke="#0f4fb8" strokeOpacity="0.18" strokeWidth="1.2" />
        <rect x="31.5" y="30" width="5.2" height="13" rx="2.6" fill="#0f2546" />
        <rect x="65" y="30" width="5.2" height="13" rx="2.6" fill="#0f2546" />
        <path d="M27 63 C38 75 62 75 74 61" fill="none" stroke="#0f2546" strokeWidth="4.2" strokeLinecap="round" />
      </g>
    ),
  }),

  /* Leather address book with coloured index tabs and an embossed portrait. */
  about: (g) => ({
    shape: "custom",
    defs: (
      <>
        {lin(g("leather"), [[0, "#c79a5e"], [1, "#94693a"]])}
        <filter id={g("grain")} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="7" />
          <feColorMatrix values="0 0 0 0 0.3  0 0 0 0 0.2  0 0 0 0 0.1  0 0 0 0.35 0" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <clipPath id={g("book")}>
          <rect x="9" y="8" width="76" height="84" rx="13" />
        </clipPath>
      </>
    ),
    body: (
      <>
        {[
          ["#7fc4ff", 20],
          ["#ffb25c", 38],
          ["#7ed67a", 56],
          ["#d6d6dc", 72],
        ].map(([c, y]) => (
          <rect key={String(y)} x="78" y={Number(y)} width="13" height="14" rx="3.5" fill={String(c)} stroke="#000" strokeOpacity="0.12" strokeWidth="0.6" />
        ))}
        <rect x="9" y="8" width="76" height="84" rx="13" fill={`url(#${g("leather")})`} />
        <g clipPath={`url(#${g("book")})`}>
          <rect x="9" y="8" width="76" height="84" fill="#000" filter={`url(#${g("grain")})`} />
          <rect x="9" y="8" width="76" height="20" fill="#fff" opacity="0.08" />
        </g>
        <rect x="9.5" y="8.5" width="75" height="83" rx="12.5" fill="none" stroke="#5b3b17" strokeOpacity="0.45" />
        {/* embossed portrait: dark lower edge + light upper edge */}
        <g fill="none" strokeWidth="3">
          <circle cx="47" cy="50.6" r="22" stroke="#fff" strokeOpacity="0.2" />
          <circle cx="47" cy="49.4" r="22" stroke="#5b3b17" strokeOpacity="0.45" />
        </g>
        <circle cx="47" cy="44" r="8" fill="#6d4a22" opacity="0.5" />
        <path d="M33 64 a15 12 0 0 1 28 0 a22 22 0 0 1-28 0z" fill="#6d4a22" opacity="0.5" />
      </>
    ),
  }),

  /* Launcher: a sunset wave plate holding a 3×3 grid of tiny apps. */
  launchpad: (g) => ({
    defs: (
      <>
        {lin(g("bg"), [[0, "#3d2a6b"], [0.55, "#d43f7c"], [1, "#ff8a5b"]], 1, 1)}
        {lin(g("plate"), [[0, "#ffffff", 0.95], [1, "#e9e6ef", 0.95]])}
      </>
    ),
    body: (
      <>
        <path d={SQUIRCLE} fill={`url(#${g("bg")})`} />
        <path d="M7 62 C30 50 56 74 93 54 V80 C80 95 20 95 7 80Z" fill="#fff" opacity="0.12" />
        <rect x="27" y="27" width="46" height="46" rx="12" fill={`url(#${g("plate")})`} style={{ filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.3))" }} />
        {[
          ["#34c759", "#ffcc00", "#ff9500"],
          ["#ff3b30", "#c7c7cc", "#ff2d55"],
          ["#af52de", "#0a84ff", "#30d5c8"],
        ].map((row, r) => row.map((c, i) => <rect key={`${r}${i}`} x={33 + i * 12} y={33 + r * 12} width="9" height="9" rx="2.6" fill={c} />))}
      </>
    ),
  }),

  /* Code editor (Experience): a folded blue bracket ribbon on a night-blue tile. */
  experience: (g) => ({
    defs: (
      <>
        {lin(g("bg"), [[0, "#24324f"], [1, "#0c1222"]])}
        {lin(g("bar"), [[0, "#52b6ff"], [1, "#1673e6"]])}
        {lin(g("arm"), [[0, "#3ea2ff"], [1, "#1a6fe0"]], 1, 1)}
        {lin(g("fold"), [[0, "#0b3f99"], [1, "#0e57c4"]])}
      </>
    ),
    body: (
      <>
        <path d={SQUIRCLE} fill={`url(#${g("bg")})`} />
        <g style={{ filter: "drop-shadow(0 3px 4px rgba(0,0,0,0.45))" }}>
          {/* upper arm of the chevron */}
          <path d="M66 19 L27 47 a4 4 0 0 0 0 6 l7 5 L66 33 Z" fill={`url(#${g("arm")})`} />
          {/* lower arm */}
          <path d="M66 81 L27 53 a4 4 0 0 1 0-6 l7-5 L66 67 Z" fill={`url(#${g("arm")})`} opacity="0.92" />
          {/* shading where the arms tuck behind the bar */}
          <path d="M58 25 L66 19 L66 33 L58 39 Z" fill={`url(#${g("fold")})`} />
          <path d="M58 75 L66 81 L66 67 L58 61 Z" fill={`url(#${g("fold")})`} />
          {/* the bar */}
          <rect x="64" y="16" width="14" height="68" rx="4" fill={`url(#${g("bar")})`} />
          <rect x="65.5" y="18" width="3" height="64" rx="1.5" fill="#fff" opacity="0.28" />
        </g>
      </>
    ),
  }),

  /* Graphite microscope with a glowing specimen. */
  research: (g) => ({
    defs: (
      <>
        {lin(g("bg"), [[0, "#e9f6ff"], [1, "#a9c3ec"]])}
        {lin(g("metal"), [[0, "#5b6170"], [0.5, "#2c303a"], [1, "#16181e"]], 1, 0)}
        {lin(g("chrome"), [[0, "#f3f5f8"], [0.5, "#a7adb8"], [1, "#6d7380"]], 1, 0)}
        <radialGradient id={g("glow")}>
          <stop offset="0" stopColor="#c8b8ff" />
          <stop offset="1" stopColor="#c8b8ff" stopOpacity="0" />
        </radialGradient>
      </>
    ),
    body: (
      <>
        <path d={SQUIRCLE} fill={`url(#${g("bg")})`} />
        <ellipse cx="50" cy="83" rx="27" ry="3" fill="#000" opacity="0.2" />
        <rect x="24" y="74" width="50" height="9" rx="3.5" fill={`url(#${g("metal")})`} />
        <path d="M60 74 C60 64 67 59 67 47 C67 37 62 31 55 28" fill="none" stroke={`url(#${g("metal")})`} strokeWidth="8.5" strokeLinecap="round" />
        <circle cx="63" cy="55" r="5.5" fill={`url(#${g("chrome")})`} stroke="#2c303a" strokeWidth="0.8" />
        <rect x="31" y="58" width="32" height="5" rx="2" fill={`url(#${g("metal")})`} />
        <rect x="36" y="56" width="16" height="2.6" rx="0.8" fill="#dfe6ff" stroke="#9aa3c0" strokeWidth="0.4" />
        <circle cx="44" cy="57" r="6" fill={`url(#${g("glow")})`} />
        <g transform="rotate(-30 46 36)">
          <rect x="40" y="17" width="12" height="34" rx="3" fill={`url(#${g("chrome")})`} stroke="#4a4f5c" strokeWidth="0.6" />
          <rect x="38.5" y="13" width="15" height="7" rx="2" fill={`url(#${g("metal")})`} />
          <rect x="42" y="50" width="8" height="6" rx="1.5" fill={`url(#${g("metal")})`} />
          <path d="M42.5 20 v28" stroke="#fff" strokeOpacity="0.7" strokeWidth="1.4" />
        </g>
      </>
    ),
  }),

  /* Blueprint-blue developer tool with a code glyph. */
  projects: (g) => ({
    defs: (
      <>
        {lin(g("bg"), [[0, "#4fb2ff"], [1, "#1652e0"]])}
        <pattern id={g("grid")} width="12.5" height="12.5" patternUnits="userSpaceOnUse" x="6" y="6">
          <path d="M12.5 0H0V12.5" fill="none" stroke="#fff" strokeOpacity="0.22" strokeWidth="0.7" />
        </pattern>
        {lin(g("glyph"), [[0, "#ffffff"], [1, "#dbe7ff"]])}
      </>
    ),
    body: (
      <>
        <path d={SQUIRCLE} fill={`url(#${g("bg")})`} />
        <path d={SQUIRCLE} fill={`url(#${g("grid")})`} />
        <g style={{ filter: "drop-shadow(0 3px 3px rgba(5,30,110,0.45))" }}>
          <path d="M50 22 L76 36 L50 50 L24 36 Z" fill="#ffffff" />
          <path d="M24 36 L50 50 L50 80 L24 66 Z" fill="#dbe7ff" />
          <path d="M76 36 L50 50 L50 80 L76 66 Z" fill="#b5ccf7" />
          <path d="M37 29 L63 43 L63 52 L57 49 L57 46 L31 32 Z" fill="#ffcf5c" />
          <path d="M50 50 L50 80" stroke="#8aa9e8" strokeWidth="0.8" />
        </g>
      </>
    ),
  }),

  /* Analytics: colourful bars with a trend line. */
  skills: (g) => ({
    defs: (
      <>
        {lin(g("bg"), [[0, "#ffffff"], [1, "#e7e9f1"]])}
        {lin(g("b1"), [[0, "#b9a8ff"], [1, "#6f55e6"]])}
        {lin(g("b2"), [[0, "#7cc6ff"], [1, "#1f7ae8"]])}
        {lin(g("b3"), [[0, "#86e3a4"], [1, "#25a85a"]])}
        {lin(g("b4"), [[0, "#ffc978"], [1, "#f08a12"]])}
      </>
    ),
    body: (
      <>
        <path d={SQUIRCLE} fill={`url(#${g("bg")})`} />
        <path d="M20 76 H80" stroke="#c4c7d2" strokeWidth="1.4" />
        {[
          [23, 54, "b1"],
          [37, 42, "b2"],
          [51, 30, "b3"],
          [65, 20, "b4"],
        ].map(([x, h, k]) => (
          <rect key={String(k)} x={Number(x)} y={76 - Number(h)} width="11" height={Number(h)} rx="2.5" fill={`url(#${g(String(k))})`} />
        ))}
        <path d="M22 50 L38 40 L52 44 L72 24" fill="none" stroke="#ff375f" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        {[
          [22, 50],
          [38, 40],
          [52, 44],
          [72, 24],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="3.4" fill="#fff" stroke="#ff375f" strokeWidth="2.2" />
        ))}
      </>
    ),
  }),

  /* Dark terminal with a white prompt. */
  terminal: (g) => ({
    defs: (
      <>
        {lin(g("bezel"), [[0, "#4a4a50"], [0.1, "#1d1d21"], [1, "#050506"]])}
        {lin(g("screen"), [[0, "#26262b"], [1, "#121215"]])}
      </>
    ),
    body: (
      <>
        <path d={SQUIRCLE} fill={`url(#${g("bezel")})`} />
        <rect x="14" y="14" width="72" height="72" rx="15" fill={`url(#${g("screen")})`} stroke="#000" strokeOpacity="0.8" />
        <rect x="14.5" y="14.5" width="71" height="71" rx="14.5" fill="none" stroke="#fff" strokeOpacity="0.07" />
        <path d="M24 30 l11 6.5 -11 6.5" fill="none" stroke="#f5f5f7" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="39" y="41" width="14" height="4.4" rx="1.2" fill="#f5f5f7" />
      </>
    ),
  }),

  /* Notepad: yellow header, perforation, ruled lines. */
  notes: (g) => ({
    defs: (
      <>
        {lin(g("paper"), [[0, "#fbfaf6"], [1, "#ebe7dd"]])}
        {lin(g("band"), [[0, "#ffe27a"], [1, "#f6c02b"]])}
        <clipPath id={g("clip")}>
          <path d={SQUIRCLE} />
        </clipPath>
      </>
    ),
    body: (
      <g clipPath={`url(#${g("clip")})`}>
        <rect width="100" height="100" fill={`url(#${g("paper")})`} />
        <rect width="100" height="30" fill={`url(#${g("band")})`} />
        <rect y="29" width="100" height="1.2" fill="#c79b10" opacity="0.4" />
        {Array.from({ length: 16 }, (_, i) => (
          <circle key={i} cx={8.5 + i * 5.6} cy="34" r="0.95" fill="#b9b4a6" />
        ))}
        {[52, 70, 88].map((y) => (
          <rect key={y} x="0" y={y} width="100" height="1.1" fill="#cfcac0" />
        ))}
      </g>
    ),
  }),

  /* Calendar: red weekday, large day number — uses the visitor's actual date. */
  calendar: (g, { date }) => {
    const weekday = date ? date.toLocaleDateString("en-GB", { weekday: "short" }).toUpperCase() : "";
    const day = date ? String(date.getDate()) : "";
    return {
      defs: <>{lin(g("bg"), [[0, "#ffffff"], [1, "#eceaf0"]])}</>,
      body: (
        <>
          <path d={SQUIRCLE} fill={`url(#${g("bg")})`} />
          <text x="50" y="31" textAnchor="middle" fontSize="15" fontWeight="600" fill="#ff3b30" fontFamily="-apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif" letterSpacing="0.5">
            {weekday}
          </text>
          <text x="50" y="78" textAnchor="middle" fontSize="48" fontWeight="300" fill="#1d1d1f" fontFamily="-apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif" letterSpacing="-2">
            {day}
          </text>
        </>
      ),
    };
  },

  /* Mail-style envelope on a sky-blue tile. */
  contact: (g) => ({
    defs: (
      <>
        {lin(g("bg"), [[0, "#2a7cf0"], [1, "#6fcbff"]])}
        {lin(g("env"), [[0, "#ffffff"], [1, "#dfe5ee"]])}
        {lin(g("flap"), [[0, "#f6f8fb"], [1, "#cdd6e3"]])}
      </>
    ),
    body: (
      <>
        <path d={SQUIRCLE} fill={`url(#${g("bg")})`} />
        <g style={{ filter: "drop-shadow(0 3px 3px rgba(0,40,120,0.35))" }}>
          <rect x="18" y="29" width="64" height="44" rx="5" fill={`url(#${g("env")})`} />
          <path d="M19 72 L43 51 M81 72 L57 51" stroke="#b7c2d3" strokeWidth="1.8" />
          <path d="M18.5 31 L50 56 L81.5 31 V34 L50 59 L18.5 34Z" fill="#b8c3d4" opacity="0.6" />
          <path d="M18 33 a4 4 0 0 1 4-4 h56 a4 4 0 0 1 4 4 L50 56Z" fill={`url(#${g("flap")})`} />
          <path d="M18.5 31.5 L50 55.5 L81.5 31.5" fill="none" stroke="#fff" strokeWidth="1" />
        </g>
      </>
    ),
  }),

  /* Photo strip: four frames on a cream strip over a deep red curtain. */
  photobooth: (g) => ({
    defs: (
      <>
        {lin(g("bg"), [[0, "#e2453c"], [1, "#8f1424"]])}
        {lin(g("paper"), [[0, "#fffdf7"], [1, "#ece4d2"]])}
        {lin(g("frame"), [[0, "#5f6b8a"], [1, "#2c3148"]])}
        <clipPath id={g("clip")}>
          <path d={SQUIRCLE} />
        </clipPath>
      </>
    ),
    body: (
      <g clipPath={`url(#${g("clip")})`}>
        <rect width="100" height="100" fill={`url(#${g("bg")})`} />
        {[14, 30, 46, 62, 78].map((x) => (
          <rect key={x} x={x} y="0" width="3" height="100" fill="#000" opacity="0.1" />
        ))}
        <g transform="rotate(-8 50 50)" style={{ filter: "drop-shadow(0 3px 3px rgba(60,0,10,0.45))" }}>
          <rect x="33" y="8" width="34" height="86" rx="2" fill={`url(#${g("paper")})`} />
          {[12, 30, 48, 66].map((y) => (
            <g key={y}>
              <rect x="37" y={y} width="26" height="15" rx="1" fill={`url(#${g("frame")})`} />
              <circle cx="50" cy={y + 6.5} r="3.2" fill="#f4c9a8" />
              <path d={`M43.5 ${y + 15} a6.5 5 0 0 1 13 0z`} fill="#f4c9a8" />
            </g>
          ))}
        </g>
      </g>
    ),
  }),

  /* Machined gear: fine outer ring and a three-spoke inner gear. */
  settings: (g) => ({
    defs: (
      <>
        {lin(g("bg"), [[0, "#e7e9ed"], [1, "#9a9ea8"]])}
        {lin(g("steel"), [[0, "#6e737e"], [1, "#2e3138"]], 1, 1)}
        {lin(g("silver"), [[0, "#f6f7f9"], [1, "#a9adb6"]], 1, 1)}
        <radialGradient id={g("well")}>
          <stop offset="0.7" stopColor="#3a3d45" />
          <stop offset="1" stopColor="#5d616b" />
        </radialGradient>
      </>
    ),
    body: (
      <>
        <path d={SQUIRCLE} fill={`url(#${g("bg")})`} />
        <circle cx="50" cy="50" r="37" fill={`url(#${g("well")})`} />
        <path d={OUTER_GEAR} fill={`url(#${g("silver")})`} fillRule="evenodd" />
        <circle cx="50" cy="50" r="27.5" fill="none" stroke="#2a2d33" strokeOpacity="0.5" strokeWidth="0.8" />
        <circle cx="50" cy="50" r="24" fill={`url(#${g("steel")})`} />
        <path d={INNER_GEAR} fill={`url(#${g("silver")})`} fillRule="evenodd" />
        {[0, 120, 240].map((a) => (
          <rect key={a} x="48" y="36.5" width="4" height="14" rx="2" fill={`url(#${g("silver")})`} transform={`rotate(${a} 50 50)`} />
        ))}
        <circle cx="50" cy="50" r="4.6" fill={`url(#${g("silver")})`} stroke="#3a3d45" strokeWidth="0.8" />
      </>
    ),
  }),

  /* Document viewer: photo-and-text page with a loupe. */
  preview: (g) => ({
    defs: <>{lin(g("bg"), [[0, "#f2f4f8"], [1, "#c9cfdb"]])}</>,
    body: (
      <>
        <path d={SQUIRCLE} fill={`url(#${g("bg")})`} />
        <rect x="24" y="16" width="52" height="68" rx="4" fill="#fff" stroke="#000" strokeOpacity="0.12" />
        <rect x="30" y="24" width="40" height="26" rx="2" fill="#bcd3f3" />
        <path d="M30 50 l12-12 9 8 6-5 13 9z" fill="#6b93d6" />
        {[57, 63, 69, 75].map((y) => (
          <rect key={y} x="30" y={y} width={y === 75 ? 24 : 40} height="2.6" rx="1.3" fill="#d6dae3" />
        ))}
        <circle cx="66" cy="68" r="13" fill="#ffffff" fillOpacity="0.4" stroke="#4a5568" strokeWidth="3.5" />
        <path d="M75 77 l8 8" stroke="#4a5568" strokeWidth="5" strokeLinecap="round" />
      </>
    ),
  }),

  /* PDF document with folded corner. */
  resume: (g) => ({
    shape: "custom",
    defs: <>{lin(g("page"), [[0, "#ffffff"], [1, "#eeeef2"]])}</>,
    body: (
      <>
        <path d="M22 6 h40 l19 19 v66 a3 3 0 0 1-3 3 H22 a3 3 0 0 1-3-3 V9 a3 3 0 0 1 3-3z" fill={`url(#${g("page")})`} stroke="#000" strokeOpacity="0.16" />
        <path d="M62 6 v15 a4 4 0 0 0 4 4 h15" fill="#e2e2e8" stroke="#000" strokeOpacity="0.14" />
        <rect x="27" y="18" width="24" height="3.6" rx="1.8" fill="#3a3a42" />
        <rect x="27" y="24.5" width="16" height="2.2" rx="1.1" fill="#9c9ca6" />
        {[33, 38, 43, 48, 53, 58].map((y, i) => (
          <rect key={y} x="27" y={y} width={i % 2 ? 40 : 46} height="2.2" rx="1.1" fill="#cfd0d8" />
        ))}
        <rect x="19" y="66" width="44" height="18" rx="3" fill="#e5483d" />
        <text x="41" y="79.5" textAnchor="middle" fontSize="13" fontWeight="800" fill="#fff" fontFamily="-apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif" letterSpacing="0.6">
          PDF
        </text>
      </>
    ),
  }),

  /* A small stack of bound papers. */
  publications: (g) => ({
    shape: "custom",
    defs: (
      <>
        {lin(g("p"), [[0, "#ffffff"], [1, "#ecedf2"]])}
        {lin(g("cover"), [[0, "#8c7cf0"], [1, "#5b45cf"]])}
      </>
    ),
    body: (
      <>
        <rect x="27" y="12" width="52" height="68" rx="3" fill="#dcd8e8" stroke="#000" strokeOpacity="0.14" transform="rotate(8 53 46)" />
        <rect x="23" y="14" width="52" height="68" rx="3" fill={`url(#${g("p")})`} stroke="#000" strokeOpacity="0.14" transform="rotate(3 49 48)" />
        <rect x="19" y="16" width="52" height="70" rx="3" fill={`url(#${g("p")})`} stroke="#000" strokeOpacity="0.18" />
        <rect x="19" y="16" width="52" height="20" rx="3" fill={`url(#${g("cover")})`} />
        <rect x="25" y="23" width="30" height="3" rx="1.5" fill="#fff" opacity="0.95" />
        <rect x="25" y="29" width="20" height="2.2" rx="1.1" fill="#fff" opacity="0.7" />
        {[44, 50, 56, 62, 68, 74].map((y, i) => (
          <rect key={y} x="25" y={y} width={i % 3 === 2 ? 26 : 40} height="2.2" rx="1.1" fill="#cfd0d8" />
        ))}
        <path d="M60 16 v16 l4-3 4 3 v-16z" fill="#ff9f0a" />
      </>
    ),
  }),

  recruiter: (g) => ({
    defs: <>{lin(g("bg"), [[0, "#46425a"], [1, "#1d1b26"]])}</>,
    body: (
      <>
        <path d={SQUIRCLE} fill={`url(#${g("bg")})`} />
        <rect x="24" y="22" width="52" height="58" rx="5" fill="#fff" />
        <rect x="31" y="31" width="22" height="4" rx="2" fill="#2b2933" />
        <rect x="31" y="39" width="34" height="2.6" rx="1.3" fill="#9b98a8" />
        {[49, 55, 61, 67].map((y) => (
          <rect key={y} x="31" y={y} width={y === 67 ? 22 : 38} height="2.6" rx="1.3" fill="#d2d0da" />
        ))}
        <circle cx="68" cy="70" r="11" fill="#6c55d8" stroke="#fff" strokeWidth="2.5" />
        <path d="M63 70 l3.5 3.5 6.5-7" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  }),
};

/** Live date for the Calendar icon (set after mount to keep SSR stable). */
function useToday(enabled: boolean) {
  const [d, setD] = useState<Date | undefined>(undefined);
  useEffect(() => {
    if (!enabled) return;
    const tick = () => setD(new Date());
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, [enabled]);
  return d;
}

export function AppIcon({ id, size = 64, className = "", title }: { id: IconId; size?: number; className?: string; title?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const g = (name: string) => `${id}-${name}-${uid}`;
  const date = useToday(id === "calendar");
  const art = ART[id](g, { date });
  const isSquircle = art.shape !== "custom";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
      style={{ filter: "drop-shadow(0 0.8px 0.6px rgba(0,0,0,0.22)) drop-shadow(0 2.5px 4px rgba(0,0,0,0.22))", overflow: "visible" }}
    >
      <defs>
        {art.defs}
        {lin(g("sheen"), [[0, "#fff", 0.28], [0.5, "#fff", 0]])}
      </defs>
      {art.body}
      {isSquircle && (
        <>
          <path d={SQUIRCLE} fill={`url(#${g("sheen")})`} pointerEvents="none" />
          <path d={SQUIRCLE_INNER} fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="0.7" />
          <path d={SQUIRCLE} fill="none" stroke="#000" strokeOpacity="0.16" strokeWidth="0.5" />
        </>
      )}
    </svg>
  );
}
