export type Theme = "light" | "dark";

/** localStorage key for an explicit choice. No key means "follow the system". */
export const THEME_STORAGE_KEY = "theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";
/** Fired in this tab after chooseTheme, so every toggle re-renders. */
const THEME_EVENT = "themechange";

/**
 * Runs in <head> before the first paint: applies the saved choice, or the
 * system setting, as data-theme on <html>. A fixed string with no user data.
 */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(t!=="light"&&t!=="dark")t=matchMedia(${JSON.stringify(
  DARK_QUERY,
)}).matches?"dark":"light";document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

function savedTheme(): Theme | null {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null; // Storage can be blocked, e.g. in some private modes.
  }
}

function systemTheme(): Theme {
  return matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

/** The theme the page should show right now. Browser only. */
export function currentTheme(): Theme {
  return savedTheme() ?? systemTheme();
}

export function applyTheme(theme: Theme) {
  document.documentElement.setAttribute("data-theme", theme);
}

/** Saves an explicit choice and applies it. */
export function chooseTheme(theme: Theme) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Not saved, but still applied for this page.
  }
  applyTheme(theme);
  window.dispatchEvent(new Event(THEME_EVENT));
}

/**
 * Calls back whenever the shown theme may have changed: the system setting
 * flipped (only matters without a saved choice) or another tab saved one.
 */
export function watchTheme(onChange: () => void): () => void {
  const media = matchMedia(DARK_QUERY);
  const sync = () => {
    applyTheme(currentTheme());
    onChange();
  };
  media.addEventListener("change", sync);
  window.addEventListener("storage", sync);
  window.addEventListener(THEME_EVENT, onChange);
  return () => {
    media.removeEventListener("change", sync);
    window.removeEventListener("storage", sync);
    window.removeEventListener(THEME_EVENT, onChange);
  };
}
