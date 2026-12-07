"use client";

import { Search, X } from "lucide-react";
import type { ReactNode } from "react";
import { TOOLBAR_HEIGHT, useWindowContext } from "@/components/desktop/WindowFrame";
import { cx } from "./primitives";

/**
 * Native-feeling building blocks for "unified" windows: a translucent
 * full-height sidebar under the traffic lights, a toolbar that doubles as
 * the window's drag region, and macOS-style controls.
 */

export function SplitView({
  sidebar,
  children,
  sidebarWidth = 210,
  showSidebar = true,
  showContent = true,
  sidebarClassName,
}: {
  sidebar: ReactNode;
  children: ReactNode;
  sidebarWidth?: number;
  showSidebar?: boolean;
  showContent?: boolean;
  sidebarClassName?: string;
}) {
  const { compact } = useWindowContext();
  return (
    <div className="flex h-full min-h-0">
      {showSidebar && (
        <aside
          className={cx("material-sidebar flex min-h-0 shrink-0 flex-col border-r border-line", compact && !showContent && "w-full border-r-0", sidebarClassName)}
          style={compact && !showContent ? undefined : { width: sidebarWidth }}
        >
          {!compact && <div data-drag-region className="shrink-0" style={{ height: TOOLBAR_HEIGHT }} />}
          <div className="scroll-area min-h-0 flex-1 overflow-y-auto px-2.5 pb-3">{sidebar}</div>
        </aside>
      )}
      {showContent && <div className="flex min-w-0 flex-1 flex-col bg-window">{children}</div>}
    </div>
  );
}

export function Toolbar({
  title,
  subtitle,
  leading,
  children,
  className,
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  leading?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const { compact } = useWindowContext();
  return (
    <div
      data-drag-region
      className={cx("flex shrink-0 select-none items-center gap-2 border-b border-line bg-window px-3", className)}
      style={{ height: compact ? 46 : TOOLBAR_HEIGHT }}
    >
      {leading}
      {title ? (
        <div className="min-w-0 flex-1 pl-1">
          <h2 className="truncate text-[15px] font-semibold leading-tight tracking-[-0.01em]">{title}</h2>
          {subtitle ? <p className="truncate text-[11.5px] leading-tight text-faint">{subtitle}</p> : null}
        </div>
      ) : (
        <div className="flex-1" />
      )}
      {children}
    </div>
  );
}

export function SidebarSection({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="mb-3">
      {title ? <p className="px-2 pb-1 pt-1.5 text-[11px] font-semibold text-faint">{title}</p> : null}
      <ul className="space-y-px">{children}</ul>
    </div>
  );
}

export function SidebarItem({
  icon,
  label,
  detail,
  selected,
  onClick,
  trailing,
}: {
  icon?: ReactNode;
  label: ReactNode;
  detail?: ReactNode;
  selected?: boolean;
  onClick: () => void;
  trailing?: ReactNode;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        aria-current={selected ? "true" : undefined}
        className={cx(
          "flex w-full items-center gap-2 rounded-[6px] px-2 text-left text-[13px] transition-colors",
          detail ? "py-1.5" : "h-[26px]",
          selected ? "bg-[var(--selection-inactive)] font-medium" : "hover:bg-hover",
        )}
      >
        {icon ? <span className="flex w-4 shrink-0 justify-center text-accent">{icon}</span> : null}
        <span className="min-w-0 flex-1">
          <span className="block truncate">{label}</span>
          {detail ? <span className="block truncate text-[11.5px] font-normal text-faint">{detail}</span> : null}
        </span>
        {trailing}
      </button>
    </li>
  );
}

export function ToolbarButton({
  label,
  children,
  onClick,
  disabled,
  pressed,
}: {
  label: string;
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  pressed?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={cx(
        "flex h-7 min-w-7 items-center justify-center rounded-[6px] px-1.5 text-muted transition-colors hover:bg-hover hover:text-ink disabled:opacity-35 disabled:hover:bg-transparent",
        pressed && "bg-[var(--selection-inactive)] text-ink",
      )}
    >
      {children}
    </button>
  );
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  size = "md",
}: {
  label: string;
  value: T;
  options: { value: T; label: ReactNode; title?: string }[];
  onChange: (v: T) => void;
  size?: "sm" | "md";
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-[7px] bg-[rgba(0,0,0,0.06)] p-[2px] dark:bg-[rgba(255,255,255,0.08)]">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          title={o.title}
          onClick={() => onChange(o.value)}
          className={cx(
            "flex items-center justify-center gap-1 rounded-[5px] font-medium transition-colors",
            size === "sm" ? "h-[22px] px-2 text-[12px]" : "h-6 px-3 text-[12.5px]",
            value === o.value ? "bg-control text-ink shadow-[0_0.5px_1.5px_rgba(0,0,0,0.25)]" : "text-muted hover:text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder = "Search",
  className,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
  label?: string;
}) {
  return (
    <label className={cx("relative flex items-center", className)}>
      <span className="sr-only">{label ?? placeholder}</span>
      <Search size={13} className="pointer-events-none absolute left-2 text-faint" aria-hidden="true" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-7 w-full rounded-[7px] bg-[rgba(0,0,0,0.055)] pl-7 pr-6 text-[13px] text-ink outline-none placeholder:text-faint focus:bg-control focus:shadow-[0_0_0_3px_var(--accent-soft),0_0_0_1px_var(--accent)] dark:bg-[rgba(255,255,255,0.08)]"
      />
      {value ? (
        <button type="button" aria-label="Clear search" onClick={() => onChange("")} className="absolute right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[rgba(0,0,0,0.25)] text-white">
          <X size={10} aria-hidden="true" />
        </button>
      ) : null}
    </label>
  );
}

/** Rounded grouped list, like System Settings / Contacts field groups. */
export function GroupBox({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("divide-y divide-[var(--line)] rounded-[10px] bg-[var(--surface-sunken)] ring-[0.5px] ring-line", className)}>{children}</div>;
}

export function PushButton({
  children,
  onClick,
  primary,
  className,
  type = "button",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { primary?: boolean }) {
  return (
    <button
      type={type}
      onClick={onClick}
      className={cx(
        "inline-flex h-[26px] items-center justify-center gap-1.5 rounded-[6px] px-3 text-[13px] font-medium transition-[filter] active:brightness-95",
        primary
          ? "bg-accent text-accent-contrast shadow-[0_0.5px_1px_rgba(0,0,0,0.3),inset_0_0.5px_0_rgba(255,255,255,0.25)]"
          : "bg-control text-ink shadow-[0_0_0_0.5px_var(--control-border),0_0.5px_1.5px_rgba(0,0,0,0.12)]",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function PushLink({
  children,
  primary,
  className,
  external,
  ...rest
}: React.AnchorHTMLAttributes<HTMLAnchorElement> & { primary?: boolean; external?: boolean }) {
  return (
    <a
      className={cx(
        "inline-flex h-[26px] items-center justify-center gap-1.5 rounded-[6px] px-3 text-[13px] font-medium",
        primary
          ? "bg-accent text-accent-contrast shadow-[0_0.5px_1px_rgba(0,0,0,0.3)]"
          : "bg-control text-ink shadow-[0_0_0_0.5px_var(--control-border),0_0.5px_1.5px_rgba(0,0,0,0.12)]",
        className,
      )}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      {...rest}
    >
      {children}
    </a>
  );
}
