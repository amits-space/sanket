import { describe, expect, it } from "vitest";
import {
  computeBlockMetrics,
  computeIndexOfDifficulty,
  summarizeBlocks,
} from "../metrics/fitts.js";

describe("fitts", () => {
  it("computes ID = log2(D / W + 1)", () => {
    // D = 360, W = 36 -> D / W + 1 = 11 -> log2(11) ≈ 3.4594316
    expect(computeIndexOfDifficulty(360, 36)).toBeCloseTo(Math.log2(11), 5);
  });

  it("computes We, IDe, TP, and errorRate on a hand-checked block", () => {
    // 18 trials with D = 360, MT = 1000 ms (1.0 s), 2 misses, and deviations alternating +5 and -5.
    // Population SD of [+5, -5, ...] = 5.
    // We = 4.133 * 5 = 20.665.
    // IDe = log2(360 / 20.665 + 1) = log2(18.4207597...) ≈ 4.20326.
    // meanMT = 1000 ms (1.0 s) -> TP = IDe / 1.0 ≈ 4.20326 bits/s.
    // errorRate = 2 / 18 ≈ 0.11111.
    const trials = Array.from({ length: 18 }, (_, i) => ({
      D: 360,
      W: 36,
      startTime: i * 1000,
      endTime: (i + 1) * 1000,
      MT: 1000,
      hit: i >= 2,
      endpointDeviation: i % 2 === 0 ? 5 : -5,
    }));

    const metrics = computeBlockMetrics(trials);
    const expectedWe = 4.133 * 5;
    const expectedIDe = Math.log2(360 / expectedWe + 1);

    expect(metrics.n).toBe(18);
    expect(metrics.misses).toBe(2);
    expect(metrics.errorRate).toBeCloseTo(2 / 18);
    expect(metrics.meanMT).toBeCloseTo(1000);
    expect(metrics.meanWe).toBeCloseTo(expectedWe);
    expect(metrics.meanIDe).toBeCloseTo(expectedIDe);
    expect(metrics.TP).toBeCloseTo(expectedIDe / 1.0);
  });

  it("returns null for IDe and TP when SD of endpointDeviation is zero", () => {
    // All deviations = 0 -> SD = 0 -> We = 0 -> must not divide by zero
    const zeroSpread = [
      { D: 360, W: 36, startTime: 0, endTime: 1000, hit: true, endpointDeviation: 0 },
      { D: 360, W: 36, startTime: 1000, endTime: 2000, hit: true, endpointDeviation: 0 },
    ];

    const metrics = computeBlockMetrics(zeroSpread);
    expect(metrics.meanWe).toBe(0);
    expect(metrics.meanIDe).toBeNull();
    expect(metrics.TP).toBeNull();
  });

  it("groups trials by block in summarizeBlocks", () => {
    const trials = [
      { participantId: "P01", device: "laptop", block: 1, condition: "default", lightingMode: "off", lightingCondition: "normal", difficulty: "medium", pointerMethod: "head", D: 360, W: 36, startTime: 0, endTime: 1000, hit: true, endpointDeviation: 4 },
      { participantId: "P01", device: "laptop", block: 1, condition: "default", lightingMode: "off", lightingCondition: "normal", difficulty: "medium", pointerMethod: "head", D: 360, W: 36, startTime: 1000, endTime: 2000, hit: true, endpointDeviation: -4 },
      { participantId: "P01", device: "laptop", block: 2, condition: "personalized", lightingMode: "on", lightingCondition: "dim", difficulty: "medium", pointerMethod: "head", D: 360, W: 36, startTime: 0, endTime: 900, hit: true, endpointDeviation: 2 },
      { participantId: "P01", device: "laptop", block: 2, condition: "personalized", lightingMode: "on", lightingCondition: "dim", difficulty: "medium", pointerMethod: "head", D: 360, W: 36, startTime: 900, endTime: 1800, hit: false, endpointDeviation: -2 },
    ];

    const summary = summarizeBlocks(trials);
    expect(summary).toHaveLength(2);
    expect(summary[0].condition).toBe("default");
    expect(summary[1].lightingCondition).toBe("dim");
    expect(summary[1].misses).toBe(1);
  });
});
