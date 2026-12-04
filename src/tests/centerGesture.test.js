import { describe, expect, it } from "vitest";
import { createCenterGestureDetector } from "../tracking/centerGesture.js";

describe("createCenterGestureDetector", () => {
  it("recognises a clean LEFT, RIGHT, UP, DOWN sequence within windowMs once", () => {
    const detector = createCenterGestureDetector({
      thresholdYaw: 0.15,
      thresholdPitch: 0.15,
      windowMs: 3000,
      cooldownMs: 2000,
    });

    // t = 0: first usable sample sets neutral (0, -0.35) -> step 0
    expect(detector.update({ yaw: 0, pitch: -0.35, confidence: 1 }, 0)).toEqual({
      recognised: false,
      step: 0,
    });
    // t = 400: LEFT (yaw = -0.2 < -0.15) -> step 1
    expect(detector.update({ yaw: -0.2, pitch: -0.35, confidence: 1 }, 400)).toEqual({
      recognised: false,
      step: 1,
    });
    // t = 900: back near neutral -> stays at step 1
    expect(detector.update({ yaw: 0, pitch: -0.35, confidence: 1 }, 900)).toEqual({
      recognised: false,
      step: 1,
    });
    // t = 1200: RIGHT (yaw = 0.2 > 0.15) -> step 2
    expect(detector.update({ yaw: 0.2, pitch: -0.35, confidence: 1 }, 1200)).toEqual({
      recognised: false,
      step: 2,
    });
    // t = 1800: UP (dpitch = 0.2 > 0.15) -> step 3
    expect(detector.update({ yaw: 0, pitch: -0.15, confidence: 1 }, 1800)).toEqual({
      recognised: false,
      step: 3,
    });
    // t = 2400: DOWN (dpitch = -0.2 < -0.15, 2400 - 400 = 2000 <= 3000) -> recognised true
    expect(detector.update({ yaw: 0, pitch: -0.55, confidence: 1 }, 2400)).toEqual({
      recognised: true,
    });
  });

  it("does not recognise the sequence when it takes longer than windowMs", () => {
    const detector = createCenterGestureDetector({
      thresholdYaw: 0.15,
      thresholdPitch: 0.15,
      windowMs: 3000,
      cooldownMs: 2000,
    });

    detector.update({ yaw: 0, pitch: 0, confidence: 1 }, 0);
    // LEFT at t = 100 -> step 1
    expect(detector.update({ yaw: -0.2, pitch: 0, confidence: 1 }, 100).step).toBe(1);
    // RIGHT at t = 1000 -> step 2
    expect(detector.update({ yaw: 0.2, pitch: 0, confidence: 1 }, 1000).step).toBe(2);
    // UP at t = 2000 -> step 3
    expect(detector.update({ yaw: 0, pitch: 0.2, confidence: 1 }, 2000).step).toBe(3);
    // DOWN at t = 3200 (3200 - 100 = 3100 > 3000) -> expires, step resets to 0
    expect(detector.update({ yaw: 0, pitch: -0.2, confidence: 1 }, 3200)).toEqual({
      recognised: false,
      step: 0,
    });
  });

  it("resets the sequence when a wrong direction occurs", () => {
    const detector = createCenterGestureDetector({
      thresholdYaw: 0.15,
      thresholdPitch: 0.15,
    });

    detector.update({ yaw: 0, pitch: 0, confidence: 1 }, 0);
    // LEFT -> step 1
    expect(detector.update({ yaw: -0.2, pitch: 0, confidence: 1 }, 200).step).toBe(1);
    // UP instead of RIGHT -> resets to step 0
    expect(detector.update({ yaw: 0, pitch: 0.2, confidence: 1 }, 400)).toEqual({
      recognised: false,
      step: 0,
    });
  });

  it("ignores repeated sequences during cooldownMs and works again afterwards", () => {
    const detector = createCenterGestureDetector({
      thresholdYaw: 0.15,
      thresholdPitch: 0.15,
      windowMs: 3000,
      cooldownMs: 2000,
    });

    detector.update({ yaw: 0, pitch: 0, confidence: 1 }, 0);
    detector.update({ yaw: -0.2, pitch: 0, confidence: 1 }, 100);
    detector.update({ yaw: 0.2, pitch: 0, confidence: 1 }, 200);
    detector.update({ yaw: 0, pitch: 0.2, confidence: 1 }, 300);
    // Completes at t = 400 -> cooldown until t = 2400
    expect(detector.update({ yaw: 0, pitch: -0.2, confidence: 1 }, 400)).toEqual({
      recognised: true,
    });

    // Attempting again inside cooldown (t = 1000..1400) -> ignored, step stays 0
    expect(detector.update({ yaw: 0, pitch: 0, confidence: 1 }, 1000)).toEqual({
      recognised: false,
      step: 0,
    });
    expect(detector.update({ yaw: -0.2, pitch: 0, confidence: 1 }, 1100)).toEqual({
      recognised: false,
      step: 0,
    });

    // After cooldown (t >= 2400), sequence works again
    expect(detector.update({ yaw: 0, pitch: 0, confidence: 1 }, 2400).step).toBe(0);
    expect(detector.update({ yaw: -0.2, pitch: 0, confidence: 1 }, 2500).step).toBe(1);
    expect(detector.update({ yaw: 0.2, pitch: 0, confidence: 1 }, 2600).step).toBe(2);
    expect(detector.update({ yaw: 0, pitch: 0.2, confidence: 1 }, 2700).step).toBe(3);
    expect(detector.update({ yaw: 0, pitch: -0.2, confidence: 1 }, 2800)).toEqual({
      recognised: true,
    });
  });

  it("skips confidence 0 samples and ignores small movements below threshold", () => {
    const detector = createCenterGestureDetector({
      thresholdYaw: 0.15,
      thresholdPitch: 0.15,
    });

    detector.update({ yaw: 0, pitch: 0, confidence: 1 }, 0);
    // Small movement (-0.1 > -0.15) -> step remains 0
    expect(detector.update({ yaw: -0.1, pitch: 0, confidence: 1 }, 100)).toEqual({
      recognised: false,
      step: 0,
    });
    // Confidence 0 with large yaw -> skipped, step remains 0
    expect(detector.update({ yaw: -0.4, pitch: 0, confidence: 0 }, 200)).toEqual({
      recognised: false,
      step: 0,
    });
    // Usable LEFT -> step 1, then confidence 0 RIGHT -> skipped, stays step 1
    expect(detector.update({ yaw: -0.2, pitch: 0, confidence: 1 }, 300).step).toBe(1);
    expect(detector.update({ yaw: 0.4, pitch: 0, confidence: 0 }, 400)).toEqual({
      recognised: false,
      step: 1,
    });
  });
});
