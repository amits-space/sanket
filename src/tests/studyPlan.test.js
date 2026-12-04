import { describe, expect, it } from "vitest";
import {
  buildSessionPlan,
  getDeviceOrder,
  participantNumberFrom,
} from "../study/studyPlan.js";

describe("studyPlan", () => {
  it("parses participant numbers and falls back to 0", () => {
    expect(participantNumberFrom("P07")).toBe(7);
    expect(participantNumberFrom("p12")).toBe(12);
    expect(participantNumberFrom("P00")).toBe(0);
    expect(participantNumberFrom("GUEST")).toBe(0);
    expect(participantNumberFrom("")).toBe(0);
  });

  it("alternates device and condition order between odd and even participants", () => {
    expect(getDeviceOrder(1)).toEqual(["laptop", "phone"]);
    expect(getDeviceOrder(2)).toEqual(["phone", "laptop"]);

    const oddPlan = buildSessionPlan({
      participantNumber: 1,
      device: "laptop",
      includeDimBlocks: true,
      includeMouseBaseline: false,
    });
    expect(oddPlan.map((b) => b.condition)).toEqual([
      "default",
      "personalized",
      "personalized",
      "personalized",
    ]);
    expect(oddPlan.slice(2).map((b) => b.lightingMode)).toEqual(["off", "on"]);

    const evenPlan = buildSessionPlan({
      participantNumber: 2,
      device: "laptop",
      includeDimBlocks: true,
      includeMouseBaseline: false,
    });
    expect(evenPlan.slice(0, 2).map((b) => b.condition)).toEqual([
      "personalized",
      "default",
    ]);
    expect(evenPlan.slice(2).map((b) => b.lightingMode)).toEqual(["on", "off"]);
  });

  it("never includes dim blocks or mouse baseline in a phone session", () => {
    const phonePlan = buildSessionPlan({
      participantNumber: 3,
      device: "phone",
      includeDimBlocks: true,
      includeMouseBaseline: true,
    });

    expect(phonePlan).toHaveLength(2);
    expect(phonePlan.every((b) => b.pointerMethod === "head")).toBe(true);
    expect(phonePlan.every((b) => b.lightingMode === "off")).toBe(true);
  });

  it("adds the mouse baseline block on laptop only when switched on", () => {
    const withoutMouse = buildSessionPlan({
      participantNumber: 1,
      device: "laptop",
      includeMouseBaseline: false,
    });
    const withMouse = buildSessionPlan({
      participantNumber: 1,
      device: "laptop",
      includeMouseBaseline: true,
    });

    expect(withoutMouse).toHaveLength(2);
    expect(withMouse).toHaveLength(3);
    expect(withMouse[2]).toMatchObject({
      blockNumber: 3,
      pointerMethod: "mouse",
      difficulty: "medium",
      lightingMode: "off",
    });
  });
});
