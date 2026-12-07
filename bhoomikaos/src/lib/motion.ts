/** Shared animation constants so every surface moves the same way. */

export const SPRING_WINDOW = { type: "spring", stiffness: 520, damping: 38, mass: 0.75 } as const;
export const SPRING_POP = { type: "spring", stiffness: 600, damping: 36, mass: 0.6 } as const;
export const SPRING_DOCK = { stiffness: 400, damping: 28, mass: 0.2 } as const;
export const EASE_OUT = [0.2, 0.8, 0.2, 1] as const;
export const MENU_FADE = { duration: 0.12, ease: EASE_OUT } as const;
