"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import {
  applyTheme,
  chooseTheme,
  currentTheme,
  watchTheme,
  type Theme,
} from "@/lib/theme";

// The server cannot know the theme; null renders a neutral button until hydration.
const serverTheme = (): Theme | null => null;

/** Switches between light and dark and remembers the choice on this device. */
export function ThemeToggle() {
  const theme = useSyncExternalStore(watchTheme, currentTheme, serverTheme);

  // React's dev-mode remount clears attributes on <html>; re-apply before paint.
  // A no-op in production, where the head script already set it.
  useLayoutEffect(() => applyTheme(currentTheme()), []);

  const next: Theme = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={() => chooseTheme(next)}
      aria-label={theme ? `Switch to ${next} theme` : "Switch theme"}
      title={theme ? `Switch to ${next} theme` : undefined}
      className="btn btn-ghost size-11 px-0"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {theme === "dark" ? (
          // Sun: offers light mode.
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </>
        ) : theme === "light" ? (
          // Moon: offers dark mode.
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
        ) : null}
      </svg>
    </button>
  );
}
