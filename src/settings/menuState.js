export const MENU_STORAGE_KEY = "sanket.detailsOpen";

// Returns the default Details menu open state for a device kind (closed on phone, open on laptop).
export function getDefaultMenuOpen(kind) {
  return kind !== "phone";
}

// Reads the saved Details menu open state from storage, falling back to the device default.
export function readMenuOpen(
  storage = typeof window !== "undefined" ? window.localStorage : null,
  kind = "laptop"
) {
  if (!storage) {
    return getDefaultMenuOpen(kind);
  }
  try {
    const raw = storage.getItem(MENU_STORAGE_KEY);
    if (raw === "true") {
      return true;
    }
    if (raw === "false") {
      return false;
    }
    return getDefaultMenuOpen(kind);
  } catch {
    return getDefaultMenuOpen(kind);
  }
}

// Saves the Details menu open state to storage.
export function writeMenuOpen(
  open,
  storage = typeof window !== "undefined" ? window.localStorage : null
) {
  if (!storage) {
    return;
  }
  try {
    storage.setItem(MENU_STORAGE_KEY, String(Boolean(open)));
  } catch {
    // Ignore storage errors.
  }
}
