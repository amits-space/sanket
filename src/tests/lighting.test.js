import { describe, expect, it } from "vitest";
import { classifyLighting, computeMeanLuma } from "../tracking/lighting.js";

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
  });
});
