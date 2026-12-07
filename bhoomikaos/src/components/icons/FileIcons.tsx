import { useId } from "react";
import type { FolderColor } from "@/store/preferences";

/** Original macOS-style folder and document icons. */

export const FOLDER_COLORS: Record<FolderColor, { label: string; back: [string, string]; front: [string, string]; rim: string; glyph: string }> = {
  blue: { label: "Blue", back: ["#4f9cec", "#3a84d8"], front: ["#a6d6ff", "#5fa9f1"], rim: "#e1f1ff", glyph: "#2f78c8" },
  graphite: { label: "Graphite", back: ["#a6a8b0", "#82858e"], front: ["#d1d3d8", "#a9acb4"], rim: "#eceef1", glyph: "#7a7d86" },
  lavender: { label: "Lavender", back: ["#ad9ef0", "#8c7ae0"], front: ["#d4cbfb", "#ab9ef2"], rim: "#ece8fe", glyph: "#7a68d4" },
  rose: { label: "Rose", back: ["#e8a5bb", "#d4829f"], front: ["#f8d1de", "#eaa9bf"], rim: "#fde9f0", glyph: "#c56e8d" },
  sage: { label: "Sage", back: ["#9fc19e", "#7aa57a"], front: ["#cde2cb", "#a3c6a2"], rim: "#e8f2e7", glyph: "#6c9a6c" },
};

export function FolderIcon({ size = 64, color = "blue", emblem }: { size?: number; color?: FolderColor; emblem?: "doc" | "flask" | "code" | "cap" | "heart" | "person" | "grid" | "star" }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const c = FOLDER_COLORS[color];
  const id = (n: string) => `fold-${n}-${uid}`;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" focusable="false" style={{ overflow: "visible", filter: "drop-shadow(0 1.5px 1.5px rgba(0,0,0,0.18))" }}>
      <defs>
        <linearGradient id={id("back")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.back[0]} />
          <stop offset="1" stopColor={c.back[1]} />
        </linearGradient>
        <linearGradient id={id("front")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.front[0]} />
          <stop offset="1" stopColor={c.front[1]} />
        </linearGradient>
      </defs>
      {/* back panel with tab */}
      <path d="M8 22 a5 5 0 0 1 5-5 h22 a5 5 0 0 1 3.6 1.5 l4.8 5 h43.6 a5 5 0 0 1 5 5 V78 a5 5 0 0 1-5 5 H13 a5 5 0 0 1-5-5z" fill={`url(#${id("back")})`} />
      {/* paper peeking out */}
      <rect x="14" y="27" width="72" height="20" rx="2" fill="#fff" opacity="0.92" />
      {/* front panel */}
      <path d="M8 36 a5 5 0 0 1 5-5 h74 a5 5 0 0 1 5 5 v42 a6 6 0 0 1-6 6 H14 a6 6 0 0 1-6-6z" fill={`url(#${id("front")})`} />
      <path d="M9 35.5 a4.5 4.5 0 0 1 4.5-4.5 h73 a4.5 4.5 0 0 1 4.5 4.5" fill="none" stroke={c.rim} strokeWidth="1.6" />
      <path d="M8 74 v4 a6 6 0 0 0 6 6 h72 a6 6 0 0 0 6-6 v-4z" fill="#000" opacity="0.06" />
      <path d="M8 36 a5 5 0 0 1 5-5 h74 a5 5 0 0 1 5 5 v42 a6 6 0 0 1-6 6 H14 a6 6 0 0 1-6-6z" fill="none" stroke="#000" strokeOpacity="0.08" />
      {emblem ? <Emblem kind={emblem} color={c.glyph} /> : null}
    </svg>
  );
}

function Emblem({ kind, color }: { kind: string; color: string }) {
  const common = { fill: "none", stroke: color, strokeWidth: 3.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, opacity: 0.85 };
  switch (kind) {
    case "doc":
      return <path d="M43 47 h10 l6 6 v16 h-16z M53 47 v6 h6" {...common} />;
    case "flask":
      return <path d="M46 46 h8 M47.5 46 v8 l-7 12 h19 l-7-12 v-8" {...common} />;
    case "code":
      return <path d="M44 51 l-6 6 6 6 M56 51 l6 6-6 6" {...common} />;
    case "cap":
      return <path d="M36 54 l14-6 14 6-14 6z M42 57 v6 c4 3 12 3 16 0 v-6" {...common} />;
    case "heart":
      return <path d="M50 66 l-9-9 a5.5 5.5 0 0 1 9-6 a5.5 5.5 0 0 1 9 6z" {...common} />;
    case "person":
      return <path d="M50 56 a5 5 0 1 0 0-10 a5 5 0 1 0 0 10z M40 67 a10 8 0 0 1 20 0" {...common} />;
    case "grid":
      return <path d="M42 49 h6 v6 h-6z M52 49 h6 v6 h-6z M42 59 h6 v6 h-6z M52 59 h6 v6 h-6z" {...common} strokeWidth={2.6} />;
    case "star":
      return <path d="M50 46 l3.5 7 7.5 1-5.5 5.2 1.4 7.6-6.9-3.7-6.9 3.7 1.4-7.6-5.5-5.2 7.5-1z" {...common} strokeWidth={2.6} />;
    default:
      return null;
  }
}

/** Generic document icon (markdown/text) with a folded corner. */
export function DocumentIcon({ size = 64, ext = "md" }: { size?: number; ext?: string }) {
  const label = ext.toUpperCase();
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" focusable="false" style={{ overflow: "visible", filter: "drop-shadow(0 1px 1.5px rgba(0,0,0,0.2))" }}>
      <path d="M24 6 h36 l20 20 v66 a3 3 0 0 1-3 3 H24 a3 3 0 0 1-3-3 V9 a3 3 0 0 1 3-3z" fill="#fff" stroke="#000" strokeOpacity="0.15" />
      <path d="M60 6 v16 a4 4 0 0 0 4 4 h16" fill="#ececf0" stroke="#000" strokeOpacity="0.12" />
      {[34, 40, 46, 52, 58, 64].map((y, i) => (
        <rect key={y} x="30" y={y} width={i % 3 === 2 ? 26 : 40} height="2.4" rx="1.2" fill="#d4d5dc" />
      ))}
      {ext === "url" ? (
        <g transform="translate(50 79)">
          <circle r="9" fill="#2f7cf6" />
          <path d="M-5 0 h10 M0 -5 c3 3 3 7 0 10 M0 -5 c-3 3-3 7 0 10" stroke="#fff" strokeWidth="1.4" fill="none" />
        </g>
      ) : (
        <text x="50" y="84" textAnchor="middle" fontSize="11" fontWeight="700" fill="#8a8b94" fontFamily="-apple-system, Helvetica, Arial, sans-serif">
          {label}
        </text>
      )}
    </svg>
  );
}
