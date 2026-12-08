"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { usePreferences } from "@/store/preferences";

const subscribers = new Map<string, (cb: () => void) => () => void>();

/** One stable subscribe function per query, so listeners aren't re-attached every render. */
function subscribeMedia(query: string) {
  const cached = subscribers.get(query);
  if (cached) return cached;
  const fn = (cb: () => void) => {
    const mq = window.matchMedia(query);
    mq.addEventListener("change", cb);
    return () => mq.removeEventListener("change", cb);
  };
  subscribers.set(query, fn);
  return fn;
}

/** SSR-safe media query hook (server snapshot is `fallback`). */
export function useMediaQuery(query: string, fallback = false): boolean {
  return useSyncExternalStore(
    subscribeMedia(query),
    () => window.matchMedia(query).matches,
    () => fallback,
  );
}

export const MOBILE_QUERY = "(max-width: 767px), (pointer: coarse) and (max-width: 1023px)";
export const useIsMobile = () => useMediaQuery(MOBILE_QUERY);

/** True once mounted on the client; used to gate localStorage-driven UI. */
export function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- standard mount flag
  useEffect(() => setMounted(true), []);
  return mounted;
}

/** Combines the OS setting with the in-app motion preference. */
export function useReducedMotion(): boolean {
  const os = useMediaQuery("(prefers-reduced-motion: reduce)");
  const pref = usePreferences((s) => s.motion);
  if (pref === "reduced") return true;
  if (pref === "full") return false;
  return os;
}

export function useSystemDark(): boolean {
  return useMediaQuery("(prefers-color-scheme: dark)");
}
