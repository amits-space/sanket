import { describe, expect, it } from "vitest";
import {
  CAPTURE_START_MS,
  collectStepA,
  collectStepB,
  DOT_DURATION_MS,
  dotPositions,
  HOLD_DURATION_MS,
  isInCaptureWindow,
  isUsableSample,
} from "../tracking/calibrationRunner.js";

describe("calibrationRunner", () => {
  it("returns 9 dot positions in row-major order inside 10% margins", () => {
    const points = dotPositions(1000, 500);
    expect(points).toHaveLength(9);
    expect(points[0]).toEqual({ x: 100, y: 50 }); // top-left
    expect(points[1]).toEqual({ x: 500, y: 50 }); // top-middle
    expect(points[2]).toEqual({ x: 900, y: 50 }); // top-right
    expect(points[4]).toEqual({ x: 500, y: 250 }); // center
    expect(points[8]).toEqual({ x: 900, y: 450 }); // bottom-right
  });

  it("checks capture window boundaries (1000 ms included, 2500 ms excluded)", () => {
    const start = 5000;
    expect(isInCaptureWindow(start + CAPTURE_START_MS - 1, start)).toBe(false);
    expect(isInCaptureWindow(start + CAPTURE_START_MS, start)).toBe(true);
    expect(isInCaptureWindow(start + DOT_DURATION_MS - 1, start)).toBe(true);
    expect(isInCaptureWindow(start + DOT_DURATION_MS, start)).toBe(false);
  });

  it("skips confidence 0 and NaN samples", () => {
    expect(isUsableSample({ yaw: 0.1, pitch: -0.3, confidence: 1 })).toBe(true);
    expect(isUsableSample({ yaw: 0.1, pitch: -0.3, confidence: 0 })).toBe(false);
    expect(isUsableSample({ yaw: NaN, pitch: -0.3, confidence: 1 })).toBe(false);
    expect(isUsableSample({ yaw: 0.1, pitch: Infinity, confidence: 1 })).toBe(false);
  });

  it("collects Step A and Step B samples inside their timing windows", () => {
    const dotStarts = [1000, 3500];
    const samples = [
      { yaw: 0.1, pitch: -0.2, confidence: 1, timestamp: 1500 }, // before 1000+1000
      { yaw: 0.2, pitch: -0.2, confidence: 1, timestamp: 2000 }, // in dot 0
      { yaw: 0.3, pitch: -0.2, confidence: 0, timestamp: 2200 }, // confidence 0 -> skip
      { yaw: 0.4, pitch: -0.2, confidence: 1, timestamp: 3500 }, // exactly 2500ms after dot 0 -> skip
      { yaw: 0.5, pitch: -0.2, confidence: 1, timestamp: 4600 }, // in dot 1
      { yaw: NaN, pitch: -0.2, confidence: 1, timestamp: 4700 }, // NaN -> skip
    ];

    expect(collectStepA(samples, dotStarts)).toEqual([
      { yaw: 0.2, pitch: -0.2 },
      { yaw: 0.5, pitch: -0.2 },
    ]);

    const holdStart = 10000;
    const holdSamples = [
      { yaw: 0.01, pitch: -0.35, confidence: 1, timestamp: 9999 },
      { yaw: 0.02, pitch: -0.35, confidence: 1, timestamp: 10000 },
      { yaw: 0.03, pitch: -0.35, confidence: 1, timestamp: 12999 },
      { yaw: 0.04, pitch: -0.35, confidence: 1, timestamp: holdStart + HOLD_DURATION_MS },
    ];

    expect(collectStepB(holdSamples, holdStart)).toEqual([
      { yaw: 0.02, pitch: -0.35 },
      { yaw: 0.03, pitch: -0.35 },
    ]);
  });
});
