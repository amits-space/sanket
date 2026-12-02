export const SETTINGS_STORAGE_KEY = "sanket.settings.v1";

// Detects whether the current device uses a coarse pointer (phone) or fine pointer (laptop).
export function detectDevice(win = typeof window !== "undefined" ? window : null) {
  if (!win || typeof win.matchMedia !== "function") {
    return "laptop";
  }
  return win.matchMedia("(pointer: coarse)").matches ? "phone" : "laptop";
}

// Reads the full settings map from storage, returning an empty object if missing or invalid.
function readAllSettings(storage) {
  if (!storage) {
    return {};
  }
  try {
    const raw = storage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      return {};
    }
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

// Saves personalized settings for a participant and device into storage.
export function saveSettings(
  participantId,
  device,
  settings,
  storage = typeof window !== "undefined" ? window.localStorage : null
) {
  if (!storage || !participantId || !device || !settings) {
    return;
  }
  try {
    const all = readAllSettings(storage);
    const byParticipant = all[participantId] && typeof all[participantId] === "object"
      ? all[participantId]
      : {};
    all[participantId] = {
      ...byParticipant,
      [device]: settings,
    };
    storage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

// Loads saved settings for a participant and device, or returns null if none exist.
export function loadSettings(
  participantId,
  device,
  storage = typeof window !== "undefined" ? window.localStorage : null
) {
  if (!storage || !participantId || !device) {
    return null;
  }
  try {
    const raw = storage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw);
    const entry = parsed?.[participantId]?.[device];
    return entry && typeof entry === "object" ? entry : null;
  } catch {
    return null;
  }
}

// Removes saved settings for a participant and device from storage.
export function clearSettings(
  participantId,
  device,
  storage = typeof window !== "undefined" ? window.localStorage : null
) {
  if (!storage || !participantId || !device) {
    return;
  }
  try {
    const all = readAllSettings(storage);
    if (!all[participantId]) {
      return;
    }
    delete all[participantId][device];
    if (Object.keys(all[participantId]).length === 0) {
      delete all[participantId];
    }
    storage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage errors.
  }
}
