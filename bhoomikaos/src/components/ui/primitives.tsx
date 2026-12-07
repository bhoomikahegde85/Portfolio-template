import type { ReactNode, ButtonHTMLAttributes, AnchorHTMLAttributes } from "react";
import { CheckCircle2, CircleDashed, FlaskRound } from "lucide-react";
import type { EvidenceLevel } from "@/data/types";

export function cx(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

type Variant = "primary" | "secondary" | "ghost";

const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-xl text-[13px] font-medium transition-[background,box-shadow,transform,color] duration-150 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none select-none";

const variants: Record<Variant, string> = {
  primary:
    "bg-charcoal text-ivory hover:bg-[#34333c] dark:bg-ivory dark:text-charcoal dark:hover:bg-white shadow-[0_1px_2px_rgba(0,0,0,0.12)]",
  secondary:
    "bg-surface-strong text-ink ring-1 ring-line-strong hover:bg-hover shadow-[0_1px_2px_rgba(37,37,43,0.06)]",
  ghost: "text-ink hover:bg-hover",
};

const sizes = { sm: "h-8 px-3", md: "h-9 px-4", lg: "h-11 px-5 text-sm" };

export function Button({
  variant = "secondary",
  size = "md",
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: keyof typeof sizes }) {
  return <button type="button" className={cx(buttonBase, variants[variant], sizes[size], className)} {...rest} />;
}

export function LinkButton({
  variant = "secondary",
  size = "md",
  className,
  external,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: Variant; size?: keyof typeof sizes; external?: boolean }) {
  return (
    <a
      className={cx(buttonBase, variants[variant], sizes[size], className)}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      {...rest}
    />
  );
}

export function Tag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cx("inline-flex items-center rounded-[5px] bg-[var(--surface-sunken)] px-[7px] py-[2px] text-[12px] text-muted ring-[0.5px] ring-line", className)}>
      {children}
    </span>
  );
}

const evidenceStyles: Record<EvidenceLevel, { label: string; color: string; Icon: typeof CheckCircle2 }> = {
  verified: { label: "Verified", color: "var(--success)", Icon: CheckCircle2 },
  exploratory: { label: "Exploratory", color: "var(--warning)", Icon: FlaskRound },
  ongoing: { label: "Ongoing", color: "var(--accent)", Icon: CircleDashed },
};

/** Evidence level as a quiet inline label (icon + small caps), not a pill. */
export function EvidenceBadge({ level, compact = false }: { level: EvidenceLevel; compact?: boolean }) {
  const s = evidenceStyles[level];
  return (
    <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.04em]" style={{ color: s.color }} title={`${s.label} finding`}>
      <s.Icon size={13} aria-hidden="true" />
      {compact ? <span className="sr-only">{s.label}</span> : s.label}
    </span>
  );
}

export function SectionLabel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <h3 className={cx("mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-faint", className)}>
      {children}
    </h3>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-sunken px-1.5 font-sans text-[11px] font-medium text-muted ring-1 ring-line">
      {children}
    </kbd>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex h-full min-h-40 flex-col items-center justify-center gap-1 p-8 text-center">
      <p className="text-sm font-medium text-ink">{title}</p>
      {children ? <p className="max-w-xs text-[13px] text-muted">{children}</p> : null}
    </div>
  );
}
