import { describe, expect, it } from "vitest";
import {
  LOWER_LIP_INNER,
  MOUTH_LEFT_CORNER,
  MOUTH_RIGHT_CORNER,
  mouthOpenRatio,
  UPPER_LIP_INNER,
} from "../tracking/mouthOpen.js";

// Builds minimal mouth landmarks for closed, open, or narrow-width tests.
function makeMouthLandmarks(verticalGap, width = 0.1) {
  const landmarks = [];
  landmarks[MOUTH_LEFT_CORNER] = { x: 0.5 - width / 2, y: 0.7 };
  landmarks[MOUTH_RIGHT_CORNER] = { x: 0.5 + width / 2, y: 0.7 };
  landmarks[UPPER_LIP_INNER] = { x: 0.5, y: 0.7 - verticalGap / 2 };
  landmarks[LOWER_LIP_INNER] = { x: 0.5, y: 0.7 + verticalGap / 2 };
  return landmarks;
}

describe("mouthOpenRatio", () => {
  it("gives a small ratio when closed and a larger ratio when open", () => {
    // Closed: vertical = 0.01, horizontal = 0.10 -> 0.01 / 0.10 = 0.10
    const closed = mouthOpenRatio(makeMouthLandmarks(0.01));
    // Open: vertical = 0.05, horizontal = 0.10 -> 0.05 / 0.10 = 0.50
    const open = mouthOpenRatio(makeMouthLandmarks(0.05));

    expect(closed).toBeCloseTo(0.1);
    expect(open).toBeCloseTo(0.5);
    expect(open).toBeGreaterThan(closed);
  });

  it("returns null when landmarks are missing or mouth width is below 0.001", () => {
    expect(mouthOpenRatio([])).toBeNull();
    expect(mouthOpenRatio(null)).toBeNull();

    const missingCorner = makeMouthLandmarks(0.03);
    delete missingCorner[MOUTH_RIGHT_CORNER];
    expect(mouthOpenRatio(missingCorner)).toBeNull();

    // Zero-width mouth: horizontal = 0.0005 < 0.001 -> null
    expect(mouthOpenRatio(makeMouthLandmarks(0.02, 0.0005))).toBeNull();
  });
});
