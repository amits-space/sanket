export const THEME_KEY = "sanket.theme";

// Reads the saved theme ("dark" or "light") from storage, or returns null when missing or invalid.
export function readSavedTheme(storage) {
  try {
    const raw = storage?.getItem(THEME_KEY);
    if (raw === "dark" || raw === "light") {
      return raw;
    }
    return null;
  } catch {
    return null;
  }
}

// Saves the chosen theme ("dark" or "light") to storage, ignoring storage errors.
export function writeTheme(theme, storage) {
  const normalized = theme === "light" ? "light" : "dark";
  try {
    storage?.setItem(THEME_KEY, normalized);
  } catch {
    // Ignore storage errors so theme toggling still works for the session.
  }
}

// Detects the device colour scheme via matchMedia, defaulting to "dark" if unavailable.
export function detectSystemTheme(win) {
  try {
    if (win && typeof win.matchMedia === "function") {
      if (win.matchMedia("(prefers-color-scheme: light)").matches) {
        return "light";
      }
      if (win.matchMedia("(prefers-color-scheme: dark)").matches) {
        return "dark";
      }
    }
  } catch {
    // Fall back to dark when matchMedia is unavailable or throws.
  }
  return "dark";
}

// Returns the initial theme: saved preference first, then system colour scheme, then "dark".
export function resolveInitialTheme({ storage, win } = {}) {
  return readSavedTheme(storage) || detectSystemTheme(win);
}

// Returns the opposite theme ("light" for "dark", or "dark" for "light").
export function toggleThemeValue(current) {
  return current === "light" ? "dark" : "light";
}
