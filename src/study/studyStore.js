export const CONSENT_STORAGE_KEY = "sanket.consent.v1";
export const STUDY_STATE_STORAGE_KEY = "sanket.studyState.v1";
export const SUS_STORAGE_KEY = "sanket.sus.v1";

// Returns window.localStorage when running in a browser, or null in non-DOM environments.
function defaultStorage() {
  return typeof window !== "undefined" ? window.localStorage : null;
}

// Safely reads and parses a JSON value from storage, returning fallback on missing or bad JSON.
function readJson(key, fallback, storage) {
  if (!storage) {
    return fallback;
  }
  try {
    const raw = storage.getItem(key);
    if (!raw) {
      return fallback;
    }
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

// Safely serializes and writes a JSON value to storage without throwing.
function writeJson(key, value, storage) {
  if (!storage) {
    return;
  }
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors.
  }
}

// Checks whether consent has been recorded for a participant code.
export function hasConsent(participantId, storage = defaultStorage()) {
  if (!participantId) {
    return false;
  }
  const map = readJson(CONSENT_STORAGE_KEY, {}, storage);
  return Boolean(map && typeof map === "object" && map[participantId]?.agreed);
}

// Saves participant consent with an ISO timestamp.
export function saveConsent(participantId, storage = defaultStorage()) {
  if (!participantId) {
    return;
  }
  const map = readJson(CONSENT_STORAGE_KEY, {}, storage);
  const next = map && typeof map === "object" ? { ...map } : {};
  next[participantId] = {
    agreed: true,
    timestamp: new Date().toISOString(),
  };
  writeJson(CONSENT_STORAGE_KEY, next, storage);
}

// Removes saved consent for one participant code.
export function clearConsentFor(participantId, storage = defaultStorage()) {
  if (!participantId) {
    return;
  }
  const map = readJson(CONSENT_STORAGE_KEY, {}, storage);
  if (map && typeof map === "object" && map[participantId]) {
    const next = { ...map };
    delete next[participantId];
    writeJson(CONSENT_STORAGE_KEY, next, storage);
  }
}

// Builds the composite storage key for a participant and device session.
function sessionKey(participantId, device) {
  return `${participantId}::${device}`;
}

// Loads saved study progress for a participant and device, or null if none exists.
export function loadStudyState(
  participantId,
  device,
  storage = defaultStorage()
) {
  if (!participantId || !device) {
    return null;
  }
  const map = readJson(STUDY_STATE_STORAGE_KEY, {}, storage);
  const entry = map?.[sessionKey(participantId, device)];
  return entry && typeof entry === "object" ? entry : null;
}

// Saves study session progress (completed blocks, SUS done flag, and session options).
export function saveStudyState(state, storage = defaultStorage()) {
  if (!state || !state.participantId || !state.device) {
    return;
  }
  const map = readJson(STUDY_STATE_STORAGE_KEY, {}, storage);
  const next = map && typeof map === "object" ? { ...map } : {};
  next[sessionKey(state.participantId, state.device)] = state;
  writeJson(STUDY_STATE_STORAGE_KEY, next, storage);
}

// Removes all saved study session states for a participant across devices.
export function clearStudyStateFor(participantId, storage = defaultStorage()) {
  if (!participantId) {
    return;
  }
  const map = readJson(STUDY_STATE_STORAGE_KEY, {}, storage);
  if (!map || typeof map !== "object") {
    return;
  }
  const next = {};
  for (const [key, value] of Object.entries(map)) {
    if (value && value.participantId !== participantId) {
      next[key] = value;
    }
  }
  writeJson(STUDY_STATE_STORAGE_KEY, next, storage);
}

// Loads all recorded SUS score entries.
export function loadSusScores(storage = defaultStorage()) {
  const list = readJson(SUS_STORAGE_KEY, [], storage);
  return Array.isArray(list) ? list : [];
}

// Loads recorded SUS score entries for a specific participant code.
export function loadSusScoresFor(participantId, storage = defaultStorage()) {
  return loadSusScores(storage).filter(
    (row) => row && row.participantId === participantId
  );
}

// Saves or replaces the SUS score entry for a participant and device session.
export function saveSusScore(entry, storage = defaultStorage()) {
  if (!entry || !entry.participantId || !entry.device) {
    return;
  }
  const filtered = loadSusScores(storage).filter(
    (row) =>
      !(
        row &&
        row.participantId === entry.participantId &&
        row.device === entry.device
      )
  );
  filtered.push(entry);
  writeJson(SUS_STORAGE_KEY, filtered, storage);
}

// Removes all saved SUS score entries for a participant code.
export function clearSusFor(participantId, storage = defaultStorage()) {
  if (!participantId) {
    return;
  }
  const remaining = loadSusScores(storage).filter(
    (row) => row && row.participantId !== participantId
  );
  writeJson(SUS_STORAGE_KEY, remaining, storage);
}
