import { describe, expect, it } from "vitest";
import {
  clamp,
  computeCalibration,
  median,
  percentile,
  standardDeviation,
} from "../settings/calibrate.js";

// Builds n identical or slightly varying {yaw, pitch} samples for testing.
function makeSamples(count, fn) {
  return Array.from({ length: count }, (_, i) => fn(i));
}

describe("calibrate math helpers", () => {
  it("computes percentile, median, and population SD on a fixed example", () => {
    const values = [10, 20, 30, 40, 50];
    // For [10, 20, 30, 40, 50] (n = 5):
    // index(5%) = 0.05 * 4 = 0.2 -> 10 * 0.8 + 20 * 0.2 = 12
    // index(95%) = 0.95 * 4 = 3.8 -> 40 * 0.2 + 50 * 0.8 = 48
    // median = 30
    // mean = 30, squared diffs = [400, 100, 0, 100, 400], sum = 1000, variance = 200, SD = sqrt(200) ≈ 14.1421
    expect(percentile(values, 5)).toBeCloseTo(12);
    expect(percentile(values, 95)).toBeCloseTo(48);
    expect(median(values)).toBeCloseTo(30);
    expect(standardDeviation(values)).toBeCloseTo(Math.sqrt(200));
  });

  it("throws on empty arrays for percentile and standardDeviation", () => {
    expect(() => percentile([], 50)).toThrow();
    expect(() => standardDeviation([])).toThrow();
  });

  it("clamps values within min and max", () => {
    expect(clamp(-5, 0, 10)).toBe(0);
    expect(clamp(15, 0, 10)).toBe(10);
    expect(clamp(4, 0, 10)).toBe(4);
  });
});

describe("computeCalibration", () => {
  const validStepA = makeSamples(30, (i) => ({
    yaw: -0.2 + (0.4 * i) / 29,
    pitch: -0.35 + ((i % 3) - 1) * 0.15,
  }));

  it("gives a higher alpha for a steady head than a shaky head, both within 0.08 to 0.4", () => {
    // Steady head: tiny jitter around 0
    const steadyStepB = makeSamples(10, (i) => ({
      yaw: i % 2 === 0 ? 0.002 : -0.002,
      pitch: -0.35 + (i % 2 === 0 ? 0.002 : -0.002),
    }));
    // Shaky head: large jitter
    const shakyStepB = makeSamples(10, (i) => ({
      yaw: i % 2 === 0 ? 0.12 : -0.12,
      pitch: -0.35 + (i % 2 === 0 ? 0.12 : -0.12),
    }));

    const steady = computeCalibration(validStepA, steadyStepB);
    const shaky = computeCalibration(validStepA, shakyStepB);

    expect(steady.alpha).toBeGreaterThan(shaky.alpha);
    expect(steady.alpha).toBeGreaterThanOrEqual(0.08);
    expect(steady.alpha).toBeLessThanOrEqual(0.4);
    expect(shaky.alpha).toBeGreaterThanOrEqual(0.08);
    expect(shaky.alpha).toBeLessThanOrEqual(0.4);
  });

  it("never sets rangeYaw or rangePitch below 0.05 even with zero movement", () => {
    const stillA = makeSamples(30, () => ({ yaw: 0.1, pitch: -0.3 }));
    const stillB = makeSamples(10, () => ({ yaw: 0.1, pitch: -0.3 }));
    const result = computeCalibration(stillA, stillB);

    expect(result.rangeYaw).toBe(0.05);
    expect(result.rangePitch).toBe(0.05);
  });

  it("throws when stepA has fewer than 30 samples or stepB has fewer than 10", () => {
    const shortA = makeSamples(29, () => ({ yaw: 0, pitch: 0 }));
    const okB = makeSamples(10, () => ({ yaw: 0, pitch: 0 }));
    const shortB = makeSamples(9, () => ({ yaw: 0, pitch: 0 }));

    expect(() => computeCalibration(shortA, okB)).toThrow();
    expect(() => computeCalibration(validStepA, shortB)).toThrow();
  });
});
