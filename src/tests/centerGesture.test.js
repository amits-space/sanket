import { describe, expect, it } from "vitest";
import { createCenterGestureDetector } from "../tracking/centerGesture.js";

describe("createCenterGestureDetector (triple blink)", () => {
  it("recognises three blinks within windowMs once", () => {
    const detector = createCenterGestureDetector({
      windowMs: 3000,
      cooldownMs: 2000,
    });

    // t = 0: eyes open (ear 0.30) -> step 0
    expect(detector.update({ ear: 0.3, confidence: 1 }, 0)).toEqual({
      recognised: false,
      step: 0,
    });

    // Blink 1: close at t = 200, open at t = 350 -> step 1
    expect(detector.update({ ear: 0.12, confidence: 1 }, 200).step).toBe(0);
    expect(detector.update({ ear: 0.3, confidence: 1 }, 350)).toEqual({
      recognised: false,
      step: 1,
    });

    // Blink 2: close at t = 700, open at t = 850 -> step 2
    detector.update({ ear: 0.12, confidence: 1 }, 700);
    expect(detector.update({ ear: 0.3, confidence: 1 }, 850)).toEqual({
      recognised: false,
      step: 2,
    });

    // Blink 3: close at t = 1200, open at t = 1350 -> recognised true
    detector.update({ ear: 0.12, confidence: 1 }, 1200);
    expect(detector.update({ ear: 0.3, confidence: 1 }, 1350)).toEqual({
      recognised: true,
    });
  });

  it("drops old blinks that fall outside windowMs", () => {
    const detector = createCenterGestureDetector({
      windowMs: 3000,
      cooldownMs: 2000,
    });

    // Blink 1 completes at t = 200
    detector.update({ ear: 0.12, confidence: 1 }, 100);
    expect(detector.update({ ear: 0.3, confidence: 1 }, 200).step).toBe(1);

    // Blink 2 completes at t = 2500 -> both blinks kept (step 2)
    detector.update({ ear: 0.12, confidence: 1 }, 2400);
    expect(detector.update({ ear: 0.3, confidence: 1 }, 2500).step).toBe(2);

    // Blink 3 completes at t = 3400 (3400 - 200 = 3200 > 3000) -> blink 1 expired, count is 2
    detector.update({ ear: 0.12, confidence: 1 }, 3300);
    expect(detector.update({ ear: 0.3, confidence: 1 }, 3400)).toEqual({
      recognised: false,
      step: 2,
    });
  });

  it("does not count long eye closures past maxBlinkMs as blinks", () => {
    const detector = createCenterGestureDetector({ maxBlinkMs: 800 });

    detector.update({ ear: 0.12, confidence: 1 }, 100);
    // Re-opens 1200 ms later (> 800 ms) -> ignored, step stays 0
    expect(detector.update({ ear: 0.3, confidence: 1 }, 1300)).toEqual({
      recognised: false,
      step: 0,
    });
  });

  it("ignores blinks during cooldownMs and works again afterwards", () => {
    const detector = createCenterGestureDetector({
      windowMs: 3000,
      cooldownMs: 2000,
    });

    // 3 quick blinks ending at t = 600 -> cooldown until t = 2600
    detector.update({ ear: 0.12, confidence: 1 }, 100);
    detector.update({ ear: 0.3, confidence: 1 }, 200);
    detector.update({ ear: 0.12, confidence: 1 }, 300);
    detector.update({ ear: 0.3, confidence: 1 }, 400);
    detector.update({ ear: 0.12, confidence: 1 }, 500);
    expect(detector.update({ ear: 0.3, confidence: 1 }, 600)).toEqual({
      recognised: true,
    });

    // Blinks inside cooldown (t = 1000..1500) -> ignored
    detector.update({ ear: 0.12, confidence: 1 }, 1000);
    expect(detector.update({ ear: 0.3, confidence: 1 }, 1100)).toEqual({
      recognised: false,
      step: 0,
    });

    // After cooldown (t >= 2600), 3 blinks trigger again
    detector.update({ ear: 0.12, confidence: 1 }, 2700);
    detector.update({ ear: 0.3, confidence: 1 }, 2800);
    detector.update({ ear: 0.12, confidence: 1 }, 2900);
    detector.update({ ear: 0.3, confidence: 1 }, 3000);
    detector.update({ ear: 0.12, confidence: 1 }, 3100);
    expect(detector.update({ ear: 0.3, confidence: 1 }, 3200)).toEqual({
      recognised: true,
    });
  });

  it("skips confidence 0 or null ear samples", () => {
    const detector = createCenterGestureDetector();

    detector.update({ ear: 0.12, confidence: 1 }, 100);
    detector.update({ ear: 0.3, confidence: 1 }, 200);
    expect(detector.update({ ear: 0.12, confidence: 0 }, 300)).toEqual({
      recognised: false,
      step: 1,
    });
    expect(detector.update({ ear: null, confidence: 1 }, 400)).toEqual({
      recognised: false,
      step: 1,
    });
  });
});
