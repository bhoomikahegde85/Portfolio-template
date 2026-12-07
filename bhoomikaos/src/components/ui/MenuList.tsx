"use client";

import { Check } from "lucide-react";
import { useEffect, useRef, type KeyboardEvent } from "react";
import { cx } from "./primitives";

export type MenuEntry =
  | {
      label: string;
      onSelect: () => void;
      shortcut?: string;
      disabled?: boolean;
      checked?: boolean;
    }
  | { separator: true }
  | { heading: string };

/**
 * Accessible popup menu list used by the menu bar and the desktop context
 * menu. Arrow keys move, Enter/Space selects, Escape closes.
 */
export function MenuList({
  entries,
  onClose,
  label,
  autoFocus = true,
  className,
  style,
}: {
  entries: MenuEntry[];
  onClose: (restoreFocus?: boolean) => void;
  label: string;
  autoFocus?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!autoFocus) return;
    const first = ref.current?.querySelector<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])');
    first?.focus();
  }, [autoFocus]);

  const items = () =>
    Array.from(ref.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])') ?? []);

  const onKeyDown = (e: KeyboardEvent) => {
    const list = items();
    const idx = list.indexOf(document.activeElement as HTMLElement);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      list[(idx + 1) % list.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      list[(idx - 1 + list.length) % list.length]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      list[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      list[list.length - 1]?.focus();
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onClose(true);
    } else if (e.key === "Tab") {
      onClose(false);
    }
  };

  return (
    <div
      ref={ref}
      role="menu"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cx(
        "material-menu min-w-[210px] rounded-[8px] p-[5px] text-[13px] text-ink shadow-pop",
        className,
      )}
      style={{ ...style, boxShadow: "var(--shadow-pop), inset 0 0 0 0.5px var(--glass-edge)" }}
    >
      {entries.map((entry, i) => {
        if ("separator" in entry) return <div key={i} role="separator" className="mx-[9px] my-[5px] h-px bg-[var(--line-strong)]" />;
        if ("heading" in entry)
          return (
            <div key={i} className="px-[9px] pb-0.5 pt-1 text-[11px] font-semibold text-faint">
              {entry.heading}
            </div>
          );
        return (
          <div
            key={i}
            role={entry.checked === undefined ? "menuitem" : "menuitemcheckbox"}
            aria-checked={entry.checked}
            aria-disabled={entry.disabled || undefined}
            tabIndex={-1}
            onClick={() => {
              if (entry.disabled) return;
              onClose(false);
              entry.onSelect();
            }}
            onKeyDown={(e) => {
              if ((e.key === "Enter" || e.key === " ") && !entry.disabled) {
                e.preventDefault();
                onClose(false);
                entry.onSelect();
              }
            }}
            onMouseEnter={(e) => !entry.disabled && e.currentTarget.focus()}
            className={cx(
              "flex h-[22px] cursor-default items-center rounded-[4px] pl-[5px] pr-[9px] outline-none",
              entry.disabled ? "text-faint opacity-70" : "focus:bg-accent focus:text-accent-contrast",
            )}
          >
            <span className="flex w-[17px] shrink-0 justify-center">{entry.checked ? <Check size={12} strokeWidth={2.6} aria-hidden="true" /> : null}</span>
            <span className="flex-1 truncate">{entry.label}</span>
            {entry.shortcut ? <span className="pl-8 tracking-[0.06em] opacity-55">{entry.shortcut}</span> : null}
          </div>
        );
      })}
    </div>
  );
}
