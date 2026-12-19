"use client";

// Last resort when the root layout itself fails. It replaces the whole
// document, so it carries its own minimal styling.
export default function GlobalError({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          fontFamily: "system-ui, sans-serif",
          display: "grid",
          placeItems: "center",
          minHeight: "100dvh",
          margin: 0,
          textAlign: "center",
          padding: "1.25rem",
        }}
      >
        <title>Something went wrong · To-Do</title>
        <main role="alert">
          <h1>Something went wrong</h1>
          <p>Please try again in a moment.</p>
          <button
            type="button"
            onClick={retry}
            style={{ minHeight: 44, padding: "0 1rem", fontSize: "1rem" }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
