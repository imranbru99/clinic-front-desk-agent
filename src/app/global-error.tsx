"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "Georgia, serif", background: "#f3f7f6", color: "#132421", margin: 0 }}>
        <main id="main" style={{ maxWidth: "40rem", margin: "4rem auto", padding: "0 1rem" }}>
          <p style={{ letterSpacing: "0.08em", textTransform: "uppercase", fontSize: "0.8rem" }}>Error</p>
          <h1>The front desk could not render.</h1>
          <p>Refresh the page. If it keeps failing, the database or session secret may need a look. This screen does not provide medical advice.</p>
          {error.digest ? <p>Reference {error.digest}</p> : null}
          <button type="button" onClick={() => reset()} style={{ marginTop: "1rem", padding: "0.6rem 1rem" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
