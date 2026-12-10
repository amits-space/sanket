import { detectDevice } from "./settingsStore.js";

export const NARROW_WIDTH_PX = 700;
export const PHONE_UI_SCALE = 1.15;
export const PHONE_POINTER_SCALE = 1.25;
export const LAPTOP_UI_SCALE = 1;
export const LAPTOP_POINTER_SCALE = 1;

// Dwell radius and jitter grace period constants by device (design choices, to tune on real devices).
export const DWELL_CONFIG = {
  laptop: { minRadiusPx: 40, graceMs: 300 },
  phone: { minRadiusPx: 40, viewportFraction: 0.08, graceMs: 500 },
};

// Detects device kind, orientation, and narrow-width status from a window-like object.
export function getDeviceProfile(
  win = typeof window !== "undefined" ? window : null
) {
  const kind = detectDevice(win);
  const width = win && Number.isFinite(win.innerWidth) ? win.innerWidth : 1024;
  const height = win && Number.isFinite(win.innerHeight) ? win.innerHeight : 768;

  return {
    kind,
    isPortrait: height > width,
    isNarrow: width < NARROW_WIDTH_PX,
  };
}

// Returns the CSS UI and pointer scale factors for a device kind.
export function getScaleForDevice(kind) {
  if (kind === "phone") {
    return {
      uiScale: PHONE_UI_SCALE,
      pointerScale: PHONE_POINTER_SCALE,
    };
  }
  return {
    uiScale: LAPTOP_UI_SCALE,
    pointerScale: LAPTOP_POINTER_SCALE,
  };
}

// Computes the dwell circle radius in pixels for the device and viewport dimensions.
export function dwellRadiusPx(profile, viewportWidth, viewportHeight) {
  if (profile?.kind === "phone") {
    const smallestSide = Math.min(viewportWidth, viewportHeight);
    return Math.max(
      DWELL_CONFIG.phone.minRadiusPx,
      DWELL_CONFIG.phone.viewportFraction * smallestSide
    );
  }
  return DWELL_CONFIG.laptop.minRadiusPx;
}

// Returns the dwell jitter grace period in milliseconds for the device profile.
export function dwellGraceMs(profile) {
  return profile?.kind === "phone"
    ? DWELL_CONFIG.phone.graceMs
    : DWELL_CONFIG.laptop.graceMs;
}
