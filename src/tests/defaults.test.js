import { describe, expect, it } from "vitest";
import { createDefaultSettings, DEFAULT_SETTINGS } from "../settings/defaults.js";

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
});
