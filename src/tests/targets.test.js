import { describe, expect, it } from "vitest";
import {
  buildTargets,
  evaluateSelection,
  movementAxis,
} from "../metrics/targets.js";

describe("targets", () => {
  it("builds 9 targets on the circle in clockwise order starting at top (-90 deg)", () => {
    // Screen 1000 x 800 -> min = 800, medium: D = 0.6 * 800 = 480 (r = 240), W = 0.06 * 800 = 48 (r = 24)
    const layout = buildTargets("medium", 1000, 800);
    expect(layout.D).toBeCloseTo(480);
    expect(layout.W).toBeCloseTo(48);
    expect(layout.targets).toHaveLength(9);

    // Target 0 at -90 deg (top): x = 500, y = 400 - 240 = 160
    expect(layout.targets[0].index).toBe(0);
    expect(layout.targets[0].x).toBeCloseTo(500);
    expect(layout.targets[0].y).toBeCloseTo(160);
    expect(layout.targets[0].radius).toBeCloseTo(24);

    // All targets lie on the circle of radius 240 around (500, 400) and step clockwise by 40 deg
    for (let i = 0; i < 9; i += 1) {
      const t = layout.targets[i];
      expect(Math.hypot(t.x - 500, t.y - 400)).toBeCloseTo(240);
      if (i > 0) {
        const prev = layout.targets[i - 1];
        const chord = Math.hypot(t.x - prev.x, t.y - prev.y);
        // Chord for 40 deg on radius 240 = 2 * 240 * sin(20 deg) ≈ 164.1697
        expect(chord).toBeCloseTo(2 * 240 * Math.sin((20 * Math.PI) / 180));
      }
    }
  });

  it("evaluates hits inside radius and misses outside radius", () => {
    const target = { index: 0, x: 200, y: 200, radius: 20 };
    const axis = { x: 1, y: 0 };

    // Center click: distance = 0 <= 20 -> hit true
    expect(evaluateSelection({ x: 200, y: 200 }, target, axis).hit).toBe(true);

    // Edge click: distance = 20 <= 20 -> hit true
    expect(evaluateSelection({ x: 220, y: 200 }, target, axis).hit).toBe(true);

    // Just outside W/2: distance = 21 > 20 -> hit false
    expect(evaluateSelection({ x: 221, y: 200 }, target, axis).hit).toBe(false);
  });

  it("computes signed endpointDeviation along the movement axis", () => {
    const from = { x: 100, y: 200 };
    const to = { x: 300, y: 200, radius: 20 };
    // Axis from (100, 200) to (300, 200) is unit vector (1, 0)
    const axis = movementAxis(from, to);
    expect(axis).toEqual({ x: 1, y: 0 });

    // Click at (315, 205): 15 px past target along +x -> endpointDeviation = +15, endpointOffset = +5
    const past = evaluateSelection({ x: 315, y: 205 }, to, axis);
    expect(past.endpointDeviation).toBeCloseTo(15);
    expect(past.endpointOffset).toBeCloseTo(5);

    // Click at (288, 200): 12 px short of target along +x -> endpointDeviation = -12
    const short = evaluateSelection({ x: 288, y: 200 }, to, axis);
    expect(short.endpointDeviation).toBeCloseTo(-12);
  });
});
