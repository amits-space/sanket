import { describe, expect, it } from "vitest";
import {
  DWELL_KEY,
  MOUTH_KEY,
  pickCameraId,
  readToggle,
  writeToggle,
} from "../settings/homeSettings.js";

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

describe("homeSettings", () => {
  it("returns default values when nothing is saved (dwell true, mouth false)", () => {
    const storage = createFakeStorage();
    expect(readToggle(DWELL_KEY, true, storage)).toBe(true);
    expect(readToggle(MOUTH_KEY, false, storage)).toBe(false);
  });

  it("reads saved false for dwell and round-trips writes", () => {
    const storage = createFakeStorage();
    storage.setItem(DWELL_KEY, "false");
    expect(readToggle(DWELL_KEY, true, storage)).toBe(false);

    writeToggle(MOUTH_KEY, true, storage);
    expect(readToggle(MOUTH_KEY, false, storage)).toBe(true);
  });

  it("returns default and does not throw when storage throws", () => {
    const brokenStorage = {
      getItem() {
        throw new Error("denied");
      },
      setItem() {
        throw new Error("quota");
      },
    };

    expect(readToggle(DWELL_KEY, true, brokenStorage)).toBe(true);
    expect(readToggle(MOUTH_KEY, false, brokenStorage)).toBe(false);
    expect(() => writeToggle(DWELL_KEY, false, brokenStorage)).not.toThrow();
  });

  it("picks saved camera when present, falls back to first camera, or returns empty string", () => {
    const devices = [
      { kind: "videoinput", deviceId: "cam-1", label: "Front" },
      { kind: "videoinput", deviceId: "cam-2", label: "External" },
    ];

    expect(pickCameraId("cam-2", devices)).toBe("cam-2");
    expect(pickCameraId("missing-cam", devices)).toBe("cam-1");
    expect(pickCameraId("", devices)).toBe("cam-1");
    expect(pickCameraId("cam-1", [])).toBe("");
  });
});
