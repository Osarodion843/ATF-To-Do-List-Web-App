"use client";

import { ErrorState } from "@/components/ErrorState";

// Catches failures outside the signed-in area, including in its layout.
export default function RootError(props: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <main>
      <ErrorState {...props} />
    </main>
  );
}
