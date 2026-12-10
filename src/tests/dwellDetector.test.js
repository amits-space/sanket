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

  it("resets progress when moving outside the dwell radius (with no grace period)", () => {
    const detector = createDwellDetector({
      radius: 40,
      dwellMs: 1000,
      rearmDistance: 60,
      graceMs: 0,
    });

    // t = 0: anchor at (100, 100) -> progress 0
    detector.update({ x: 100, y: 100 }, 0);
    // t = 600: within radius -> progress 0.6
    expect(detector.update({ x: 110, y: 100 }, 600).progress).toBeCloseTo(0.6);

    // t = 700: move 50 px away (> 40 px radius) with graceMs 0 -> resets to progress 0
    expect(detector.update({ x: 150, y: 100 }, 700)).toEqual({
      progress: 0,
      clicked: false,
    });

    // t = 1200: 500 ms since new anchor at t = 700 -> progress 0.5
    expect(detector.update({ x: 150, y: 100 }, 1200).progress).toBeCloseTo(0.5);
  });

  it("keeps progress during a brief jitter outside the radius and clicks when returning to the anchor", () => {
    const detector = createDwellDetector({
      radius: 40,
      dwellMs: 1000,
      rearmDistance: 60,
      graceMs: 300,
    });

    // t = 0: anchor at (100, 100) -> progress 0
    expect(detector.update({ x: 100, y: 100 }, 0)).toEqual({
      progress: 0,
      clicked: false,
    });
    // t = 500: inside radius -> progress 0.5
    expect(detector.update({ x: 100, y: 100 }, 500)).toEqual({
      progress: 0.5,
      clicked: false,
    });
    // t = 600: outside at (200, 100), 100 ms since lastInside (500) < 300 -> keeps progress 0.5
    expect(detector.update({ x: 200, y: 100 }, 600)).toEqual({
      progress: 0.5,
      clicked: false,
    });
    // t = 800: back at (100, 100) -> progress continues from anchor at 0 -> 0.8
    expect(detector.update({ x: 100, y: 100 }, 800)).toEqual({
      progress: 0.8,
      clicked: false,
    });
    // t = 1000: at (100, 100) -> progress 1, clicked true at (100, 100)
    expect(detector.update({ x: 100, y: 100 }, 1000)).toEqual({
      progress: 1,
      clicked: true,
      x: 100,
      y: 100,
    });
  });

  it("does not click while outside the radius within the grace period even when dwell time is up", () => {
    const detector = createDwellDetector({
      radius: 40,
      dwellMs: 1000,
      rearmDistance: 60,
      graceMs: 300,
    });

    // t = 0: anchor at (100, 100)
    detector.update({ x: 100, y: 100 }, 0);
    // t = 850: inside -> progress 0.85, lastInsideTime = 850
    expect(detector.update({ x: 100, y: 100 }, 850)).toEqual({
      progress: 0.85,
      clicked: false,
    });
    // t = 1050: dwell time elapsed, but outside at (200, 100) within grace (200 < 300) -> progress 0.85, clicked false
    expect(detector.update({ x: 200, y: 100 }, 1050)).toEqual({
      progress: 0.85,
      clicked: false,
    });
  });

  it("resets to progress 0 at the new point after staying outside longer than graceMs", () => {
    const detector = createDwellDetector({
      radius: 40,
      dwellMs: 1000,
      rearmDistance: 60,
      graceMs: 300,
    });

    // t = 0: anchor at (100, 100)
    detector.update({ x: 100, y: 100 }, 0);
    // t = 500: inside -> progress 0.5, lastInsideTime = 500
    expect(detector.update({ x: 100, y: 100 }, 500)).toEqual({
      progress: 0.5,
      clicked: false,
    });
    // t = 900: outside at (200, 100) for 400 ms (>= 300 ms graceMs) -> resets to progress 0 at (200, 100)
    expect(detector.update({ x: 200, y: 100 }, 900)).toEqual({
      progress: 0,
      clicked: false,
    });
    // t = 1400: 500 ms at new anchor (200, 100) -> progress 0.5
    expect(detector.update({ x: 200, y: 100 }, 1400)).toEqual({
      progress: 0.5,
      clicked: false,
    });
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

  it("exposes anchor distance and max drift during an active dwell", () => {
    const detector = createDwellDetector({
      radius: 40,
      dwellMs: 1000,
      rearmDistance: 60,
      graceMs: 300,
    });

    // Before anchor starts -> null
    expect(detector.getAnchorDistance({ x: 100, y: 100 })).toBeNull();
    expect(detector.getMaxDrift()).toBeNull();

    detector.update({ x: 100, y: 100 }, 0);
    expect(detector.getAnchorDistance({ x: 130, y: 140 })).toBeCloseTo(50);

    detector.update({ x: 130, y: 100 }, 200);
    // Max drift so far is 30 px
    expect(detector.getMaxDrift()).toBeCloseTo(30);

    // Brief excursion to (160, 100) within grace -> max drift becomes 60 px
    detector.update({ x: 160, y: 100 }, 300);
    expect(detector.getMaxDrift()).toBeCloseTo(60);
  });

  it("requires rearmDistance after markClickAt before a new dwell can start", () => {
    const detector = createDwellDetector({
      radius: 40,
      dwellMs: 1000,
      rearmDistance: 60,
    });

    detector.update({ x: 100, y: 100 }, 0);
    // Partial dwell at t = 500 -> progress 0.5
    expect(detector.update({ x: 100, y: 100 }, 500).progress).toBeCloseTo(0.5);

    // External click at (100, 100) disarms dwell
    detector.markClickAt({ x: 100, y: 100 });

    // Staying within < 60 px remains disarmed -> progress 0
    expect(detector.update({ x: 120, y: 100 }, 2000)).toEqual({
      progress: 0,
      clicked: false,
    });

    // Moving >= 60 px away re-arms at t = 3000, then clicks at t = 4000
    expect(detector.update({ x: 165, y: 100 }, 3000)).toEqual({
      progress: 0,
      clicked: false,
    });
    expect(detector.update({ x: 165, y: 100 }, 4000)).toEqual({
      progress: 1,
      clicked: true,
      x: 165,
      y: 100,
    });
  });
});
