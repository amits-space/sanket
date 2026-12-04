import { describe, expect, it } from "vitest";
import {
  createDefaultSettings,
  DEFAULT_SETTINGS,
  DEVICE_DEFAULT_RANGE,
  getDefaultSettingsFor,
} from "../settings/defaults.js";
import { loadSettings, saveSettings } from "../settings/settingsStore.js";

// Creates a minimal in-memory localStorage stub for unit tests.
function createFakeStorage() {
  const data = {};
  return {
    getItem(key) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null;
    },
    setItem(key, value) {
      data[key] = String(value);
    },
  };
}

describe("defaults", () => {
  it("provides the expected default settings fields", () => {
    expect(DEFAULT_SETTINGS).toEqual({
      centerYaw: 0,
      centerPitch: -0.35,
      rangeYaw: 0.3,
      rangePitch: 0.3,
      alpha: 0.25,
      deadZone: 2,
      dwellMs: 1000,
    });
  });

  it("creates a fresh copy with optional overrides", () => {
    const custom = createDefaultSettings({ dwellMs: 850 });
    expect(custom.dwellMs).toBe(850);
    expect(custom.alpha).toBe(0.25);
    expect(DEFAULT_SETTINGS.dwellMs).toBe(1000);
  });

  it("uses a smaller default head range for phone than laptop without overwriting saved calibration", () => {
    const phoneDefaults = getDefaultSettingsFor("phone");
    const laptopDefaults = getDefaultSettingsFor("laptop");

    expect(DEVICE_DEFAULT_RANGE.phone.rangeYaw).toBe(0.2);
    expect(phoneDefaults.rangeYaw).toBeLessThan(laptopDefaults.rangeYaw);
    expect(phoneDefaults.rangePitch).toBeLessThan(laptopDefaults.rangePitch);

    const storage = createFakeStorage();
    const calibrated = { ...phoneDefaults, rangeYaw: 0.42, alpha: 0.19 };
    saveSettings("P01", "phone", calibrated, storage);

    const active = loadSettings("P01", "phone", storage) || getDefaultSettingsFor("phone");
    expect(active).toEqual(calibrated);
  });
});
