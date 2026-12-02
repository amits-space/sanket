import { describe, expect, it } from "vitest";
import { createDwellDetector } from "../tracking/dwellDetector.js";

describe("createDwellDetector", () => {
  it("progresses from 0 to 1 over dwellMs and fires exactly one click", () => {
    const detector = createDwellDetector({
      radius: 40,
      dwellMs: 1000,
      rearmDistance: 60,
    });

    // t = 0: sets anchor -> progress 0, clicked false
    expect(detector.update({ x: 100, y: 100 }, 0)).toEqual({
      progress: 0,
      clicked: false,
    });

    // t = 500: 500 / 1000 = 0.5 -> progress 0.5, clicked false
    expect(detector.update({ x: 105, y: 100 }, 500)).toEqual({
      progress: 0.5,
      clicked: false,
    });

    // t = 1000: 1000 / 1000 = 1 -> progress 1, clicked true at (105, 100)
    expect(detector.update({ x: 105, y: 100 }, 1000)).toEqual({
      progress: 1,
      clicked: true,
      x: 105,
      y: 100,
    });
  });

  it("resets progress when moving outside the dwell radius", () => {
    const detector = createDwellDetector({
      radius: 40,
      dwellMs: 1000,
      rearmDistance: 60,
    });

    // t = 0: anchor at (100, 100) -> progress 0
    detector.update({ x: 100, y: 100 }, 0);
    // t = 600: within radius -> progress 0.6
    expect(detector.update({ x: 110, y: 100 }, 600).progress).toBeCloseTo(0.6);

    // t = 700: move 50 px away (> 40 px radius) -> resets to progress 0
    expect(detector.update({ x: 150, y: 100 }, 700)).toEqual({
      progress: 0,
      clicked: false,
    });

    // t = 1200: 500 ms since new anchor at t = 700 -> progress 0.5
    expect(detector.update({ x: 150, y: 100 }, 1200).progress).toBeCloseTo(0.5);
  });

  it("does not fire again while staying near the click point and requires rearmDistance", () => {
    const detector = createDwellDetector({
      radius: 40,
      dwellMs: 1000,
      rearmDistance: 60,
    });

    detector.update({ x: 200, y: 200 }, 0);
    // Fires at t = 1000
    expect(detector.update({ x: 200, y: 200 }, 1000).clicked).toBe(true);

    // Staying at click point or moving 40 px (< 60 px) stays disarmed -> progress 0, clicked false
    expect(detector.update({ x: 200, y: 200 }, 2500)).toEqual({
      progress: 0,
      clicked: false,
    });
    expect(detector.update({ x: 240, y: 200 }, 4000)).toEqual({
      progress: 0,
      clicked: false,
    });

    // Moving 60 px away (>= rearmDistance) re-arms and starts new anchor at t = 5000 -> progress 0
    expect(detector.update({ x: 260, y: 200 }, 5000)).toEqual({
      progress: 0,
      clicked: false,
    });

    // Holding at (260, 200) for 1000 ms (t = 6000) fires a second click
    expect(detector.update({ x: 260, y: 200 }, 6000)).toEqual({
      progress: 1,
      clicked: true,
      x: 260,
      y: 200,
    });
  });

  it("clears anchor, progress, and disarmed state when reset() is called", () => {
    const detector = createDwellDetector({
      radius: 40,
      dwellMs: 1000,
      rearmDistance: 60,
    });

    detector.update({ x: 300, y: 300 }, 0);
    // Fires at t = 1000, leaving detector disarmed
    expect(detector.update({ x: 300, y: 300 }, 1000).clicked).toBe(true);

    detector.reset();

    // Immediately after reset(), dwelling at the same spot starts fresh -> progress 0, then clicks at +1000
    expect(detector.update({ x: 300, y: 300 }, 2000)).toEqual({
      progress: 0,
      clicked: false,
    });
    expect(detector.update({ x: 300, y: 300 }, 3000)).toEqual({
      progress: 1,
      clicked: true,
      x: 300,
      y: 300,
    });
  });
});
