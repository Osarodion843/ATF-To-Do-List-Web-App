"use client";

import { useEffect } from "react";

type ErrorStateProps = { error: unknown; retry: () => void };

/** Fallback for a segment that failed to render, with a way to try again. */
export function ErrorState({ error, retry }: ErrorStateProps) {
  useEffect(() => {
    // Server errors reach the browser without details; the digest links to the server log.
    console.error(error);
  }, [error]);

  return (
    <div
      role="alert"
      className="mx-auto flex min-h-[50dvh] max-w-md flex-col items-center justify-center px-5 text-center"
    >
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="mt-2 text-muted">
        We couldn&apos;t load this page. Check your connection and try again.
      </p>
      <button type="button" onClick={retry} className="btn btn-primary mt-6">
        Try again
      </button>
    </div>
  );
}
