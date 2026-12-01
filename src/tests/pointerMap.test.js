import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "../settings/defaults.js";
import { mapToScreen } from "../tracking/pointerMap.js";

describe("mapToScreen", () => {
  const width = 1000;
  const height = 800;

  it("clamps yaw and pitch to the screen edges", () => {
    const settings = { ...DEFAULT_SETTINGS, alpha: 1, deadZone: 0 };
    const prev = { x: 500, y: 400 };

    const topRight = mapToScreen(
      { yaw: 1.5, pitch: 1.5 },
      prev,
      settings,
      width,
      height
    );
    expect(topRight).toEqual({ x: 1000, y: 0 });

    const bottomLeft = mapToScreen(
      { yaw: -1.5, pitch: -1.5 },
      prev,
      settings,
      width,
      height
    );
    expect(bottomLeft).toEqual({ x: 0, y: 800 });
  });

  it("applies exponential smoothing using settings.alpha", () => {
    const settings = { ...DEFAULT_SETTINGS, alpha: 0.25, deadZone: 0 };
    const prev = { x: 500, y: 400 };

    // yaw = 0.3 -> targetX = 1000; pitch = centerPitch -> targetY = 400
    const result = mapToScreen(
      { yaw: 0.3, pitch: settings.centerPitch },
      prev,
      settings,
      width,
      height
    );
    expect(result.x).toBeCloseTo(500 * 0.75 + 1000 * 0.25);
    expect(result.y).toBeCloseTo(400);
  });

  it("holds the previous pointer when movement is within deadZone on both axes", () => {
    const settings = { ...DEFAULT_SETTINGS, alpha: 1, deadZone: 5 };
    const prev = { x: 500, y: 400 };

    // Small yaw/pitch shift around center: < 5 px on both axes
    const held = mapToScreen(
      { yaw: settings.centerYaw + 0.001, pitch: settings.centerPitch - 0.001 },
      prev,
      settings,
      width,
      height
    );
    expect(held).toEqual(prev);
  });

  it("moves when at least one axis exceeds deadZone", () => {
    const settings = { ...DEFAULT_SETTINGS, alpha: 1, deadZone: 5 };
    const prev = { x: 500, y: 400 };

    // yaw = 0.03 -> 0.1 * 500 = 50 px change (>= 5 px)
    const moved = mapToScreen(
      { yaw: 0.03, pitch: 0 },
      prev,
      settings,
      width,
      height
    );
    expect(moved.x).toBeGreaterThan(prev.x);
  });
});
