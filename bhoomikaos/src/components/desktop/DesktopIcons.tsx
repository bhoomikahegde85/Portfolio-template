"use client";

import { useRef, useState, type PointerEvent } from "react";
import { downloadResume, openFinderAt, openResume } from "@/lib/actions";
import { usePreferences } from "@/store/preferences";
import { useUI } from "@/store/ui";
import { useWindows, MENU_BAR_HEIGHT, DOCK_RESERVE } from "@/store/windows";
import { AppIcon } from "@/components/icons/AppIcons";
import { FolderIcon } from "@/components/icons/FileIcons";
import { cx } from "@/components/ui/primitives";
import type { MenuEntry } from "@/components/ui/MenuList";

interface DesktopItem {
  id: string;
  label: string;
  kind: "folder" | "pdf";
  emblem?: "doc" | "flask" | "code" | "cap" | "heart";
  open: () => void;
}

const ITEMS: DesktopItem[] = [
  { id: "resume", label: "Resume.pdf", kind: "pdf", open: openResume },
  { id: "experience", label: "Experience", kind: "folder", open: () => openFinderAt("Experience") },
  { id: "research", label: "Research", kind: "folder", open: () => openFinderAt("Research") },
  { id: "projects", label: "Projects", kind: "folder", open: () => openFinderAt("Projects") },
  { id: "education", label: "Education", kind: "folder", open: () => openFinderAt("Education") },
  { id: "beyond", label: "Beyond Work", kind: "folder", open: () => openFinderAt("Beyond Work") },
];

/** Desktop grid: columns fill from the top-right, like macOS. */
const CELL_W = 92;
const CELL_H = 98;
const MARGIN_RIGHT = 14;
const MARGIN_TOP = MENU_BAR_HEIGHT + 10;

export function DesktopIcons({ onDark }: { onDark: boolean }) {
  const viewport = useWindows((s) => s.viewport);
  const positions = usePreferences((s) => s.iconPositions);
  const folderColor = usePreferences((s) => s.folderColor);
  const setIconPosition = usePreferences((s) => s.setIconPosition);
  const resetIcons = usePreferences((s) => s.resetIcons);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [drag, setDrag] = useState<{ id: string; x: number; y: number } | null>(null);
  const [marquee, setMarquee] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const moved = useRef(false);
  // Double-click is detected on pointer-up because pointer capture (used for
  // dragging) suppresses the native dblclick event in some browsers.
  const lastClick = useRef<{ id: string; t: number } | null>(null);

  const rows = Math.max(1, Math.floor((viewport.h - MARGIN_TOP - DOCK_RESERVE) / CELL_H));
  const cellPos = (col: number, row: number) => ({ x: viewport.w - MARGIN_RIGHT - CELL_W * (col + 1), y: MARGIN_TOP + row * CELL_H });
  const defaultPos = (i: number) => cellPos(Math.floor(i / rows), i % rows);
  const snap = (p: { x: number; y: number }) => {
    const col = Math.max(0, Math.round((viewport.w - MARGIN_RIGHT - CELL_W - p.x) / CELL_W));
    const row = Math.min(rows - 1, Math.max(0, Math.round((p.y - MARGIN_TOP) / CELL_H)));
    const c = cellPos(col, row);
    return { x: Math.max(8, c.x), y: c.y };
  };
  /** If another icon already sits in the target cell, use the nearest free one. */
  const freeCell = (id: string, target: { x: number; y: number }) => {
    const taken = new Set(
      ITEMS.map((it, i) => ({ it, p: snap(positions[it.id] ?? defaultPos(i)) }))
        .filter(({ it }) => it.id !== id)
        .map(({ p }) => `${p.x},${p.y}`),
    );
    if (!taken.has(`${target.x},${target.y}`)) return target;
    for (let n = 0; n < rows * 8; n++) {
      const c = cellPos(Math.floor(n / rows), n % rows);
      const p = { x: Math.max(8, c.x), y: c.y };
      if (!taken.has(`${p.x},${p.y}`)) return p;
    }
    return target;
  };
  const posOf = (item: DesktopItem, i: number) => (drag?.id === item.id ? drag : snap(positions[item.id] ?? defaultPos(i)));

  const onItemPointerDown = (e: PointerEvent, item: DesktopItem, origin: { x: number; y: number }) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    if (e.metaKey || e.shiftKey) {
      setSelected((s) => {
        const n = new Set(s);
        if (n.has(item.id)) n.delete(item.id);
        else n.add(item.id);
        return n;
      });
    } else if (!selected.has(item.id)) {
      setSelected(new Set([item.id]));
    }
    moved.current = false;
    const start = { x: e.clientX, y: e.clientY };
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    const onMove = (ev: globalThis.PointerEvent) => {
      const dx = ev.clientX - start.x;
      const dy = ev.clientY - start.y;
      if (!moved.current && Math.hypot(dx, dy) < 4) return;
      moved.current = true;
      setDrag({ id: item.id, x: origin.x + dx, y: origin.y + dy });
    };
    const cleanup = () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onCancel);
    };
    const onCancel = () => {
      cleanup();
      moved.current = false;
      setDrag(null);
    };
    const onUp = (ev: globalThis.PointerEvent) => {
      cleanup();
      if (moved.current) {
        setIconPosition(item.id, freeCell(item.id, snap({ x: origin.x + ev.clientX - start.x, y: origin.y + ev.clientY - start.y })));
        lastClick.current = null;
      } else if (ev.pointerType !== "mouse") {
        item.open();
      } else {
        const now = performance.now();
        if (lastClick.current?.id === item.id && now - lastClick.current.t < 450) {
          lastClick.current = null;
          item.open();
        } else {
          lastClick.current = { id: item.id, t: now };
        }
      }
      setDrag(null);
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onCancel);
  };

  // Rubber-band selection on the empty desktop.
  const onBackgroundPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 || e.target !== e.currentTarget) return;
    setSelected(new Set());
    const x0 = e.clientX;
    const y0 = e.clientY;
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    const onMove = (ev: globalThis.PointerEvent) => {
      const m = { x0, y0, x1: ev.clientX, y1: ev.clientY };
      setMarquee(m);
      const L = Math.min(m.x0, m.x1);
      const R = Math.max(m.x0, m.x1);
      const T = Math.min(m.y0, m.y1);
      const B = Math.max(m.y0, m.y1);
      const hit = new Set<string>();
      ITEMS.forEach((it, i) => {
        const p = snap(positions[it.id] ?? defaultPos(i));
        if (p.x + 18 < R && p.x + CELL_W - 18 > L && p.y < B && p.y + 80 > T) hit.add(it.id);
      });
      setSelected(hit);
    };
    const onUp = () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      setMarquee(null);
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
  };

  const itemMenu = (item: DesktopItem): MenuEntry[] => [
    { label: "Open", onSelect: item.open },
    ...(item.kind === "pdf"
      ? ([{ label: "Download", onSelect: downloadResume }] as MenuEntry[])
      : ([{ label: "Show in Finder", onSelect: () => openFinderAt(item.label) }] as MenuEntry[])),
    { separator: true },
    { label: "Clean Up", onSelect: resetIcons },
  ];

  return (
    <div className="absolute inset-0" onPointerDown={onBackgroundPointerDown}>
      <ul aria-label="Desktop" className="contents">
        {ITEMS.map((item, i) => {
          const pos = posOf(item, i);
          const isSel = selected.has(item.id);
          return (
            <li key={item.id} className="absolute" style={{ left: pos.x, top: pos.y, width: CELL_W, zIndex: drag?.id === item.id ? 5 : 1 }}>
              <button
                type="button"
                onPointerDown={(e) => onItemPointerDown(e, item, pos)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    item.open();
                  }
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setSelected(new Set([item.id]));
                  useUI.getState().openContextMenu(e.clientX, e.clientY, itemMenu(item));
                }}
                aria-label={`${item.label}. Double-click or press Enter to open.`}
                aria-pressed={isSel}
                className={cx("group flex w-full touch-none flex-col items-center gap-[3px] rounded-[6px] pt-1 outline-none focus-visible:shadow-none", drag?.id === item.id && "opacity-75")}
              >
                <span
                  className={cx(
                    "flex h-[66px] w-[70px] items-center justify-center rounded-[6px] transition-colors duration-100",
                    isSel ? "bg-[rgba(0,0,0,0.16)] ring-[0.5px] ring-[rgba(0,0,0,0.12)] dark:bg-[rgba(255,255,255,0.16)]" : "",
                  )}
                >
                  {item.kind === "folder" ? <FolderIcon size={62} color={folderColor} /> : <AppIcon id="resume" size={58} />}
                </span>
                <span
                  className={cx(
                    "max-w-[88px] rounded-[4px] px-[5px] py-[1px] text-center text-[12px] font-medium leading-[15px] group-focus-visible:ring-2 group-focus-visible:ring-[var(--accent)]",
                    isSel ? "bg-accent text-accent-contrast" : onDark ? "text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.9),0_0_8px_rgba(0,0,0,0.35)]" : "text-[#1d1d1f] [text-shadow:0_0_6px_rgba(255,255,255,0.85)]",
                  )}
                >
                  {item.label}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {marquee && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute border border-[rgba(108,85,216,0.75)] bg-[rgba(108,85,216,0.16)]"
          style={{
            left: Math.min(marquee.x0, marquee.x1),
            top: Math.min(marquee.y0, marquee.y1),
            width: Math.abs(marquee.x1 - marquee.x0),
            height: Math.abs(marquee.y1 - marquee.y0),
          }}
        />
      )}
    </div>
  );
}
