import { describe, expect, it } from "vitest";
import {
  adjustSettingsForLighting,
  classifyLighting,
  computeMeanLuma,
  getLightingCondition,
} from "../tracking/lighting.js";

describe("lighting", () => {
  it("computes mean luma from RGBA pixels", () => {
    const black = new Uint8ClampedArray([0, 0, 0, 255, 0, 0, 0, 255]);
    expect(computeMeanLuma(black)).toBe(0);

    const white = new Uint8ClampedArray([255, 255, 255, 255]);
    expect(computeMeanLuma(white)).toBeCloseTo(255);

    const mixed = new Uint8ClampedArray([100, 100, 100, 255, 200, 200, 200, 255]);
    expect(computeMeanLuma(mixed)).toBeCloseTo(150);
  });

  it("classifies brightness below 70 as dim and 70 or above as normal", () => {
    expect(classifyLighting(69.9)).toBe("dim");
    expect(classifyLighting(70)).toBe("normal");
    expect(classifyLighting(null)).toBeNull();
    expect(getLightingCondition(50)).toBe("dim");
    expect(getLightingCondition(120)).toBe("normal");
    expect(getLightingCondition(null)).toBeNull();
  });

  it("lowers alpha only when lightingMode is on and condition is dim, floored at 0.08", () => {
    const base = { alpha: 0.25, dwellMs: 1000 };
    const adjusted = adjustSettingsForLighting(base, "dim", "on");

    expect(adjusted.alpha).toBeCloseTo(0.15);
    expect(base.alpha).toBe(0.25);

    const floorTest = adjustSettingsForLighting({ alpha: 0.12 }, "dim", "on");
    expect(floorTest.alpha).toBe(0.08);

    expect(adjustSettingsForLighting(base, "dim", "off").alpha).toBe(0.25);
    expect(adjustSettingsForLighting(base, "normal", "on").alpha).toBe(0.25);
  });
});
