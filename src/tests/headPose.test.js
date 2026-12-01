import { describe, expect, it } from "vitest";
import { computeHeadPose } from "../tracking/headPose.js";

// Builds a minimal landmark array with nose tip (1) and outer eye corners (33, 263).
function makeLandmarks(nose, leftEye, rightEye) {
  const landmarks = [];
  landmarks[1] = nose;
  landmarks[33] = leftEye;
  landmarks[263] = rightEye;
  return landmarks;
}

describe("computeHeadPose", () => {
  it("returns 0, 0 for a centered face", () => {
    const landmarks = makeLandmarks(
      { x: 0.5, y: 0.5 },
      { x: 0.4, y: 0.5 },
      { x: 0.6, y: 0.5 }
    );
    const pose = computeHeadPose(landmarks);
    expect(pose.yaw).toBeCloseTo(0);
    expect(pose.pitch).toBeCloseTo(0);
  });

  it("gives positive yaw when turning right in mirrored camera coordinates", () => {
    const landmarks = makeLandmarks(
      { x: 0.45, y: 0.5 },
      { x: 0.4, y: 0.5 },
      { x: 0.6, y: 0.5 }
    );
    const pose = computeHeadPose(landmarks);
    expect(pose.yaw).toBeGreaterThan(0);
  });

  it("gives negative yaw when turning left in mirrored camera coordinates", () => {
    const landmarks = makeLandmarks(
      { x: 0.55, y: 0.5 },
      { x: 0.4, y: 0.5 },
      { x: 0.6, y: 0.5 }
    );
    const pose = computeHeadPose(landmarks);
    expect(pose.yaw).toBeLessThan(0);
  });

  it("gives positive pitch when looking up and negative when looking down", () => {
    const up = makeLandmarks(
      { x: 0.5, y: 0.45 },
      { x: 0.4, y: 0.5 },
      { x: 0.6, y: 0.5 }
    );
    const down = makeLandmarks(
      { x: 0.5, y: 0.55 },
      { x: 0.4, y: 0.5 },
      { x: 0.6, y: 0.5 }
    );
    expect(computeHeadPose(up).pitch).toBeGreaterThan(0);
    expect(computeHeadPose(down).pitch).toBeLessThan(0);
  });

  it("returns 0, 0 when eye distance is too small or landmarks are missing", () => {
    const tiny = makeLandmarks(
      { x: 0.5, y: 0.5 },
      { x: 0.5, y: 0.5 },
      { x: 0.5001, y: 0.5 }
    );
    expect(computeHeadPose(tiny)).toEqual({ yaw: 0, pitch: 0 });
    expect(computeHeadPose([])).toEqual({ yaw: 0, pitch: 0 });
  });
});
