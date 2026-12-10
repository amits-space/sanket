import { describe, expect, it } from "vitest";
import {
  createMouthClickDetector,
  shouldAcceptSelection,
} from "../tracking/mouthClick.js";

describe("createMouthClickDetector", () => {
  it("fires one click when mouth opens and closes over 300 ms", () => {
    const detector = createMouthClickDetector();

    // t = 0: closed (0.15 < 0.25) -> open false, clicked false
    expect(
      detector.update({ x: 250, y: 300, mouth: 0.15, confidence: 1 }, 0)
    ).toEqual({ clicked: false, open: false, openMs: 0 });

    // t = 100: opens (0.45 > 0.35) -> open true, openMs 0
    expect(
      detector.update({ x: 250, y: 300, mouth: 0.45, confidence: 1 }, 100)
    ).toEqual({ clicked: false, open: true, openMs: 0 });

    // t = 400: closes (0.15 < 0.25) after 300 ms (in [150, 800]) -> clicked true at (250, 300)
    expect(
      detector.update({ x: 260, y: 310, mouth: 0.15, confidence: 1 }, 400)
    ).toEqual({ clicked: true, open: false, openMs: 300, x: 260, y: 310 });
  });

  it("does not fire when open shorter than minOpenMs (100 ms)", () => {
    const detector = createMouthClickDetector();

    // t = 100: open (0.45)
    detector.update({ x: 100, y: 100, mouth: 0.45, confidence: 1 }, 100);
    // t = 200: close (0.15) after 100 ms (< 150 ms) -> clicked false
    expect(
      detector.update({ x: 100, y: 100, mouth: 0.15, confidence: 1 }, 200)
    ).toEqual({ clicked: false, open: false, openMs: 100 });
  });

  it("does not fire when held open for 1200 ms (> maxOpenMs)", () => {
    const detector = createMouthClickDetector();

    // t = 100: open (0.45)
    detector.update({ x: 100, y: 100, mouth: 0.45, confidence: 1 }, 100);
    // t = 1300: still open after 1200 ms (> 800 ms) -> reverts to open: false, waits for close
    expect(
      detector.update({ x: 100, y: 100, mouth: 0.45, confidence: 1 }, 1300)
    ).toEqual({ clicked: false, open: false, openMs: 0 });

    // t = 1400: still open -> still ignored, open: false
    expect(
      detector.update({ x: 100, y: 100, mouth: 0.45, confidence: 1 }, 1400)
    ).toEqual({ clicked: false, open: false, openMs: 0 });

    // t = 1500: closes -> does not fire
    expect(
      detector.update({ x: 100, y: 100, mouth: 0.15, confidence: 1 }, 1500)
    ).toEqual({ clicked: false, open: false, openMs: 0 });
  });

  it("uses hysteresis between 0.25 and 0.35 so flicker does not count as multiple opens", () => {
    const detector = createMouthClickDetector();

    // t = 100: open (0.38 > 0.35) -> open true
    expect(
      detector.update({ x: 100, y: 100, mouth: 0.38, confidence: 1 }, 100).open
    ).toBe(true);

    // t = 250: drops to 0.30 (still >= 0.25) -> stays open (same openStartTime 100)
    expect(
      detector.update({ x: 100, y: 100, mouth: 0.30, confidence: 1 }, 250)
    ).toEqual({ clicked: false, open: true, openMs: 150 });

    // t = 350: rises to 0.36 -> still the same single open (openMs = 250)
    expect(
      detector.update({ x: 100, y: 100, mouth: 0.36, confidence: 1 }, 350)
    ).toEqual({ clicked: false, open: true, openMs: 250 });

    // t = 450: finally drops below 0.25 (0.20) -> fires one click with openMs 350
    expect(
      detector.update({ x: 100, y: 100, mouth: 0.20, confidence: 1 }, 450)
    ).toEqual({ clicked: true, open: false, openMs: 350, x: 100, y: 100 });
  });

  it("ignores opens and closes within cooldownMs after a click", () => {
    const detector = createMouthClickDetector({ cooldownMs: 1000 });

    detector.update({ x: 100, y: 100, mouth: 0.45, confidence: 1 }, 100);
    // Click fires at t = 400 -> cooldown until t = 1400
    expect(
      detector.update({ x: 100, y: 100, mouth: 0.15, confidence: 1 }, 400).clicked
    ).toBe(true);

    // Second open/close at t = 600..900 (< 1400) -> ignored
    detector.update({ x: 100, y: 100, mouth: 0.45, confidence: 1 }, 600);
    expect(
      detector.update({ x: 100, y: 100, mouth: 0.15, confidence: 1 }, 900).clicked
    ).toBe(false);

    // Third open/close after cooldown at t = 1500..1800 -> fires
    detector.update({ x: 100, y: 100, mouth: 0.45, confidence: 1 }, 1500);
    expect(
      detector.update({ x: 100, y: 100, mouth: 0.15, confidence: 1 }, 1800).clicked
    ).toBe(true);
  });

  it("resets on null mouth or zero confidence samples", () => {
    const detector = createMouthClickDetector();

    detector.update({ x: 100, y: 100, mouth: 0.45, confidence: 1 }, 100);
    // Null mouth resets -> open false
    expect(
      detector.update({ x: 100, y: 100, mouth: null, confidence: 1 }, 200)
    ).toEqual({ clicked: false, open: false, openMs: 0 });

    // Closing right after null does not fire because open state was reset
    expect(
      detector.update({ x: 100, y: 100, mouth: 0.15, confidence: 1 }, 350)
    ).toEqual({ clicked: false, open: false, openMs: 0 });
  });

  it("deduplicates mouth and dwell selections within 300 ms", () => {
    expect(shouldAcceptSelection(null, 500, 300)).toBe(true);
    // 200 ms gap (<= 300 ms) -> rejected
    expect(shouldAcceptSelection(1000, 1200, 300)).toBe(false);
    // Exactly 300 ms gap -> rejected
    expect(shouldAcceptSelection(1000, 1300, 300)).toBe(false);
    // 301 ms gap (> 300 ms) -> accepted
    expect(shouldAcceptSelection(1000, 1301, 300)).toBe(true);
  });
});
