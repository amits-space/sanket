import { describe, expect, it } from "vitest";
import { buildDemoSummary } from "../demo/demoSummary.js";

describe("demoSummary", () => {
  it("computes hits, error rate percent, and mean MT from demo selections", () => {
    const trials = [
      { D: 360, W: 36, startTime: 0, endTime: 1000, hit: true, endpointDeviation: 2 },
      { D: 360, W: 36, startTime: 1000, endTime: 2200, hit: true, endpointDeviation: -2 },
      { D: 360, W: 36, startTime: 2200, endTime: 3600, hit: false, endpointDeviation: 30 },
    ];

    const summary = buildDemoSummary(trials);
    // 2 hits out of 3, 1 miss -> 33%, meanMT = (1000 + 1200 + 1400) / 3 = 1200 ms
    expect(summary).toEqual({
      total: 3,
      hits: 2,
      misses: 1,
      errorRatePercent: 33,
      meanMtMs: 1200,
    });
  });

  it("returns null error rate and mean MT when no trials exist", () => {
    expect(buildDemoSummary([])).toEqual({
      total: 0,
      hits: 0,
      misses: 0,
      errorRatePercent: null,
      meanMtMs: null,
    });
  });
});
