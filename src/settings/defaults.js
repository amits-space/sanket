// Default pointer and dwell settings used before calibration or in the baseline condition.
// centerPitch defaults to -0.35 because the nose tip sits below the eye line in a neutral pose.
export const DEFAULT_SETTINGS = {
  centerYaw: 0,
  centerPitch: -0.35,
  rangeYaw: 0.3,
  rangePitch: 0.3,
  alpha: 0.25,
  deadZone: 2,
  dwellMs: 1000,
};

// Returns a fresh copy of the default settings, optionally overridden with custom fields.
export function createDefaultSettings(overrides = {}) {
  return {
    ...DEFAULT_SETTINGS,
    ...overrides,
  };
}
