export const PARTICIPANT_STORAGE_KEY = "sanket.participant";

// Trims and uppercases a participant code, falling back to "P00" if empty.
export function normalizeParticipantCode(text) {
  const cleaned = String(text ?? "").trim().toUpperCase();
  return cleaned || "P00";
}

// Saves the last used participant code to storage.
export function saveParticipantCode(
  code,
  storage = typeof window !== "undefined" ? window.localStorage : null
) {
  if (!storage) {
    return;
  }
  try {
    storage.setItem(PARTICIPANT_STORAGE_KEY, normalizeParticipantCode(code));
  } catch {
    // Ignore storage errors.
  }
}

// Loads the last used participant code from storage, defaulting to "P00".
export function loadParticipantCode(
  storage = typeof window !== "undefined" ? window.localStorage : null
) {
  if (!storage) {
    return "P00";
  }
  try {
    const saved = storage.getItem(PARTICIPANT_STORAGE_KEY);
    return normalizeParticipantCode(saved);
  } catch {
    return "P00";
  }
}
