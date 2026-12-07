/** Keyboard shortcut catalogue shown in Help → Keyboard Shortcuts and menus. */

export const isMacLike = () =>
  typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);

export const modKey = () => (isMacLike() ? "⌘" : "Ctrl+");
export const altKey = () => (isMacLike() ? "⌥" : "Alt+");

export interface ShortcutDef {
  keys: (mod: string, alt: string) => string;
  description: string;
}

export const SHORTCUTS: ShortcutDef[] = [
  { keys: (m) => `${m}K`, description: "Open Spotlight search" },
  { keys: (_, a) => `${a}R`, description: "Recruiter Mode" },
  { keys: (_, a) => `${a}W`, description: "Close the focused window" },
  { keys: (_, a) => `${a}M`, description: "Minimise the focused window" },
  { keys: (_, a) => `${a}Z`, description: "Maximise / restore the focused window" },
  { keys: (_, a) => `${a}\``, description: "Cycle between windows" },
  { keys: (_, a) => `${a}D`, description: "Show desktop (minimise all)" },
  { keys: (_, a) => `${a}↑ or F3`, description: "Mission Control" },
  { keys: (_, a) => `${a}L or F4`, description: "Launchpad" },
  { keys: (_, a) => `${a}T`, description: "Toggle light / dark" },
  { keys: (_, a) => `${a}1 … ${a}0`, description: "Open dock apps in order" },
  { keys: () => "?", description: "Show keyboard shortcuts" },
  { keys: () => "Esc", description: "Close menus and dialogs" },
  { keys: () => "Arrows on a title bar", description: "Move window (Shift: faster, Alt: resize)" },
];
