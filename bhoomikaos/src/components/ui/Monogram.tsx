/**
 * Original BhoomikaOS mark: a solid monochrome badge with a cut-out "bh"
 * ligature. Sits where a system logo would in the menu bar.
 */
export function Monogram({ size = 16, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className={className} focusable="false">
      <defs>
        <mask id="bh-mark-cut">
          <rect width="32" height="32" fill="#fff" />
          {/* b */}
          <path d="M8 7.5v16.5" stroke="#000" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M8 18.2a4.6 4.6 0 1 1 9.2 0a4.6 4.6 0 1 1-9.2 0" fill="none" stroke="#000" strokeWidth="3.2" />
          {/* h */}
          <path d="M20.6 7.5v16.5M20.6 17.4a3.6 3.6 0 0 1 7.2 0V24" fill="none" stroke="#000" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </mask>
      </defs>
      <rect x="1" y="1" width="30" height="30" rx="9" fill="currentColor" mask="url(#bh-mark-cut)" />
    </svg>
  );
}
