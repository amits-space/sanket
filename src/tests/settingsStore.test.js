import { describe, expect, it } from "vitest";
import {
  clearSettings,
  detectDevice,
  loadSettings,
  saveSettings,
  SETTINGS_STORAGE_KEY,
} from "../settings/settingsStore.js";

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

describe("settingsStore", () => {
  it("saves and loads settings for a participant and device", () => {
    const storage = createFakeStorage();
    const sample = { centerYaw: 0.02, centerPitch: -0.34, alpha: 0.3 };

    saveSettings("P01", "laptop", sample, storage);
    expect(loadSettings("P01", "laptop", storage)).toEqual(sample);
  });

  it("keeps phone and laptop entries separate", () => {
    const storage = createFakeStorage();
    const laptopSettings = { alpha: 0.3, dwellMs: 900 };
    const phoneSettings = { alpha: 0.2, dwellMs: 1100 };

    saveSettings("P02", "laptop", laptopSettings, storage);
    saveSettings("P02", "phone", phoneSettings, storage);

    expect(loadSettings("P02", "laptop", storage)).toEqual(laptopSettings);
    expect(loadSettings("P02", "phone", storage)).toEqual(phoneSettings);

    clearSettings("P02", "laptop", storage);
    expect(loadSettings("P02", "laptop", storage)).toBeNull();
    expect(loadSettings("P02", "phone", storage)).toEqual(phoneSettings);
  });

  it("returns null for missing data or invalid JSON", () => {
    const storage = createFakeStorage();
    expect(loadSettings("P99", "laptop", storage)).toBeNull();

    storage.setItem(SETTINGS_STORAGE_KEY, "{not valid json");
    expect(loadSettings("P01", "laptop", storage)).toBeNull();
  });

  it("detects phone for coarse pointer and laptop for fine pointer", () => {
    const phoneWin = { matchMedia: () => ({ matches: true }) };
    const laptopWin = { matchMedia: () => ({ matches: false }) };

    expect(detectDevice(phoneWin)).toBe("phone");
    expect(detectDevice(laptopWin)).toBe("laptop");
  });
});
