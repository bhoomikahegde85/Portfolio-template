"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "-apple-system, system-ui, sans-serif", background: "#F8C8D4", color: "#1d1d1f" }}>
        <main style={{ minHeight: "100dvh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, padding: 32, textAlign: "center" }}>
          <h1 style={{ fontSize: 22, fontWeight: 600, margin: 0 }}>Something went wrong loading the desktop.</h1>
          <div style={{ display: "flex", gap: 16, fontSize: 14 }}>
            <button type="button" onClick={reset} style={{ font: "inherit", background: "none", border: 0, color: "#0a64d8", cursor: "pointer", padding: 0 }}>
              Try again
            </button>
            <a href="/recruiter" style={{ color: "#0a64d8" }}>Open the one-page portfolio</a>
          </div>
        </main>
      </body>
    </html>
  );
}
