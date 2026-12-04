import { describe, expect, it } from "vitest";
import { computeEyeAspectRatio } from "../tracking/eyeBlink.js";

// Builds minimal landmarks for open or closed eyes.
function makeEyeLandmarks(verticalOffset) {
  const landmarks = [];
  // Right eye: width = 0.1
  landmarks[33] = { x: 0.3, y: 0.5 };
  landmarks[133] = { x: 0.4, y: 0.5 };
  landmarks[159] = { x: 0.35, y: 0.5 - verticalOffset / 2 };
  landmarks[145] = { x: 0.35, y: 0.5 + verticalOffset / 2 };

  // Left eye: width = 0.1
  landmarks[362] = { x: 0.6, y: 0.5 };
  landmarks[263] = { x: 0.7, y: 0.5 };
  landmarks[386] = { x: 0.65, y: 0.5 - verticalOffset / 2 };
  landmarks[374] = { x: 0.65, y: 0.5 + verticalOffset / 2 };
  return landmarks;
}

describe("computeEyeAspectRatio", () => {
  it("returns a higher ratio when eyes are open than when eyes are closed", () => {
    const open = computeEyeAspectRatio(makeEyeLandmarks(0.03));
    const closed = computeEyeAspectRatio(makeEyeLandmarks(0.01));

    // Open: 0.03 / 0.1 = 0.30; Closed: 0.01 / 0.1 = 0.10
    expect(open).toBeCloseTo(0.3);
    expect(closed).toBeCloseTo(0.1);
    expect(open).toBeGreaterThan(closed);
  });

  it("returns null when landmarks are missing or eye width is near zero", () => {
    expect(computeEyeAspectRatio([])).toBeNull();
    const tiny = [];
    tiny[33] = { x: 0.5, y: 0.5 };
    tiny[133] = { x: 0.5001, y: 0.5 };
    tiny[159] = { x: 0.5, y: 0.49 };
    tiny[145] = { x: 0.5, y: 0.51 };
    expect(computeEyeAspectRatio(tiny)).toBeNull();
  });
});
