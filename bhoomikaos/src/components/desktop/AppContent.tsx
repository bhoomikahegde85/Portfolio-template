"use client";

import dynamic from "next/dynamic";
import { Component, type ComponentType, type ReactNode } from "react";
import type { AppId } from "@/lib/apps";
import type { WindowPayload } from "@/store/windows";

export interface AppProps {
  payload: WindowPayload;
  /** True when rendered in the full-screen mobile shell. */
  compact?: boolean;
}

function Loading() {
  return (
    <div className="flex h-full items-center justify-center" role="status" aria-label="Loading">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-line-strong border-t-accent" />
    </div>
  );
}

const load = (loader: () => Promise<{ default: ComponentType<AppProps> }>) =>
  dynamic(loader, { loading: Loading });

/** Each app is code-split so the desktop shell loads fast. */
const APP_COMPONENTS: Record<AppId, ComponentType<AppProps>> = {
  finder: load(() => import("@/components/apps/Finder")),
  about: load(() => import("@/components/apps/About")),
  experience: load(() => import("@/components/apps/ExperienceApp")),
  research: load(() => import("@/components/apps/ResearchLab")),
  projects: load(() => import("@/components/apps/Projects")),
  skills: load(() => import("@/components/apps/Skills")),
  terminal: load(() => import("@/components/apps/Terminal")),
  notes: load(() => import("@/components/apps/Notes")),
  calendar: load(() => import("@/components/apps/Calendar")),
  contact: load(() => import("@/components/apps/Contact")),
  photobooth: load(() => import("@/components/apps/PhotoBooth")),
  settings: load(() => import("@/components/apps/Settings")),
  preview: load(() => import("@/components/apps/Preview")),
};

class AppErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.error("[BhoomikaOS] app crashed:", error);
  }
  render() {
    if (this.state.failed) {
      return (
        <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
          <p className="text-sm font-medium">This app hit an unexpected problem.</p>
          <button
            type="button"
            className="text-[13px] text-accent underline underline-offset-4"
            onClick={() => this.setState({ failed: false })}
          >
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function AppContent({ id, payload, compact }: { id: AppId; payload: WindowPayload; compact?: boolean }) {
  const C = APP_COMPONENTS[id];
  return (
    <AppErrorBoundary>
      <C payload={payload} compact={compact} />
    </AppErrorBoundary>
  );
}
