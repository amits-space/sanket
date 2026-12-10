export const DWELL_KEY = "sanket.dwellEnabled";
export const MOUTH_KEY = "sanket.mouthClickEnabled";
export const CAMERA_KEY = "sanket.cameraDeviceId";

// Returns window.localStorage when running in a browser, or null in non-DOM environments.
function defaultStorage() {
  return typeof window !== "undefined" ? window.localStorage : null;
}

// Reads a boolean toggle from storage, returning defaultValue if missing, invalid, or on error.
export function readToggle(key, defaultValue, storage = defaultStorage()) {
  if (!storage || !key) {
    return defaultValue;
  }
  try {
    const raw = storage.getItem(key);
    if (raw === "true") {
      return true;
    }
    if (raw === "false") {
      return false;
    }
    return defaultValue;
  } catch {
    return defaultValue;
  }
}

// Writes a boolean toggle as "true" or "false" to storage without throwing.
export function writeToggle(key, value, storage = defaultStorage()) {
  if (!storage || !key) {
    return;
  }
  try {
    storage.setItem(key, value ? "true" : "false");
  } catch {
    // Ignore storage errors.
  }
}

// Reads the saved camera deviceId from storage, returning "" if missing or on error.
export function readCameraId(storage = defaultStorage()) {
  if (!storage) {
    return "";
  }
  try {
    return storage.getItem(CAMERA_KEY) || "";
  } catch {
    return "";
  }
}

// Writes the selected camera deviceId as a plain string to storage without throwing.
export function writeCameraId(deviceId, storage = defaultStorage()) {
  if (!storage) {
    return;
  }
  try {
    storage.setItem(CAMERA_KEY, String(deviceId || ""));
  } catch {
    // Ignore storage errors.
  }
}

// Returns savedId if it matches a video device in devices, otherwise the first video deviceId or "".
export function pickCameraId(savedId, devices) {
  if (!Array.isArray(devices) || devices.length === 0) {
    return "";
  }
  const videoDevices = devices.filter(
    (d) => d && (!d.kind || d.kind === "videoinput")
  );
  if (videoDevices.length === 0) {
    return "";
  }
  if (savedId && videoDevices.some((d) => d.deviceId === savedId)) {
    return savedId;
  }
  return videoDevices[0].deviceId || "";
}
