"use client";

import { useEffect } from "react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[BhoomikaOS] page crashed:", error);
  }, [error]);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-canvas p-8 text-center text-ink">
      <h1 className="text-[22px] font-semibold">Something went wrong loading the desktop.</h1>
      <div className="mt-2 flex gap-4 text-[14px]">
        <button type="button" onClick={reset} className="font-medium text-accent underline-offset-4 hover:underline">
          Try again
        </button>
        <a href="/recruiter" className="font-medium text-accent underline-offset-4 hover:underline">
          Open the one-page portfolio
        </a>
      </div>
    </main>
  );
}
