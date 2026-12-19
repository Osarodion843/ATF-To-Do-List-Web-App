"use client";

import { ErrorState } from "@/components/ErrorState";

// Catches failures in signed-in pages; the header and Log out stay usable.
export default function AppError(props: { error: unknown; retry: () => void }) {
  return <ErrorState {...props} />;
}
