"use client";

/** Last resort if the root layout itself fails. Plain HTML, no app styles. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100dvh", margin: 0, background: "#f7f6fb", color: "#141e38" }}>
        <main style={{ textAlign: "center", padding: 24 }}>
          <h1 style={{ fontWeight: 400, fontStyle: "italic", fontFamily: "Georgia, serif" }}>Something went wrong</h1>
          <p style={{ color: "#5b6079" }}>Nothing was lost. Try again in a moment.</p>
          <button type="button" onClick={reset} style={{ font: "inherit", border: "1px solid #e6e2f0", borderRadius: 999, padding: "10px 20px", background: "transparent", cursor: "pointer" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
