export const TRIALS_STORAGE_KEY = "sanket.trials.v1";

// Returns window.localStorage when running in a browser, or null in non-DOM environments.
function defaultStorage() {
  return typeof window !== "undefined" ? window.localStorage : null;
}

// Loads all recorded study trials from storage, returning an empty list if missing or invalid.
export function loadTrials(storage = defaultStorage()) {
  if (!storage) {
    return [];
  }
  try {
    const raw = storage.getItem(TRIALS_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// Appends one trial record to storage without throwing on storage errors.
export function appendTrial(trial, storage = defaultStorage()) {
  if (!storage || !trial || typeof trial !== "object") {
    return;
  }
  try {
    const all = loadTrials(storage);
    all.push(trial);
    storage.setItem(TRIALS_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage errors so logging never crashes the study UI.
  }
}

// Appends an array of trial records for a completed block into storage.
export function appendTrials(trials, storage = defaultStorage()) {
  if (!storage || !Array.isArray(trials) || trials.length === 0) {
    return;
  }
  try {
    const all = loadTrials(storage);
    storage.setItem(TRIALS_STORAGE_KEY, JSON.stringify([...all, ...trials]));
  } catch {
    // Ignore storage errors.
  }
}

// Loads all recorded trials belonging to a specific participant code.
export function loadTrialsFor(participantId, storage = defaultStorage()) {
  const all = loadTrials(storage);
  return all.filter((trial) => trial && trial.participantId === participantId);
}

// Removes all recorded trials for a specific participant code from storage.
export function clearTrialsFor(participantId, storage = defaultStorage()) {
  if (!storage || !participantId) {
    return;
  }
  try {
    const remaining = loadTrials(storage).filter(
      (trial) => trial && trial.participantId !== participantId
    );
    storage.setItem(TRIALS_STORAGE_KEY, JSON.stringify(remaining));
  } catch {
    // Ignore storage errors.
  }
}
