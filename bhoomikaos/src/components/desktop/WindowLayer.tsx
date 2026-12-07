"use client";

import { AnimatePresence } from "framer-motion";
import { useWindows, type WindowState } from "@/store/windows";
import { WindowFrame } from "./WindowFrame";
import { AppContent } from "./AppContent";

export function WindowLayer() {
  const windows = useWindows((s) => s.windows);
  const list = (Object.values(windows) as WindowState[]).sort((a, b) => a.openedAt - b.openedAt);
  return (
    <div className="pointer-events-none absolute inset-0 [&>*]:pointer-events-auto" aria-live="off">
      <AnimatePresence>
        {list.map((w) => (
          <WindowFrame key={w.id} win={w}>
            <AppContent id={w.id} payload={w.payload} />
          </WindowFrame>
        ))}
      </AnimatePresence>
    </div>
  );
}
