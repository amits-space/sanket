import { describe, expect, it } from "vitest";
import {
  dwellGraceMs,
  dwellRadiusPx,
  getDeviceProfile,
  getScaleForDevice,
  LAPTOP_POINTER_SCALE,
  LAPTOP_UI_SCALE,
  PHONE_POINTER_SCALE,
  PHONE_UI_SCALE,
} from "../settings/deviceProfile.js";

// Builds a fake window object with coarse or fine pointer and viewport dimensions.
function makeWindow({ coarse, width, height }) {
  return {
    innerWidth: width,
    innerHeight: height,
    matchMedia: () => ({ matches: coarse }),
  };
}

describe("deviceProfile", () => {
  it("classifies phone portrait, phone landscape, laptop wide, and laptop narrow", () => {
    expect(
      getDeviceProfile(makeWindow({ coarse: true, width: 390, height: 844 }))
    ).toEqual({
      kind: "phone",
      isPortrait: true,
      isNarrow: true,
    });

    expect(
      getDeviceProfile(makeWindow({ coarse: true, width: 844, height: 390 }))
    ).toEqual({
      kind: "phone",
      isPortrait: false,
      isNarrow: false,
    });

    expect(
      getDeviceProfile(makeWindow({ coarse: false, width: 1280, height: 800 }))
    ).toEqual({
      kind: "laptop",
      isPortrait: false,
      isNarrow: false,
    });

    expect(
      getDeviceProfile(makeWindow({ coarse: false, width: 600, height: 800 }))
    ).toEqual({
      kind: "laptop",
      isPortrait: true,
      isNarrow: true,
    });
  });

  it("returns larger scales for phone than for laptop", () => {
    expect(getScaleForDevice("phone")).toEqual({
      uiScale: PHONE_UI_SCALE,
      pointerScale: PHONE_POINTER_SCALE,
    });
    expect(getScaleForDevice("laptop")).toEqual({
      uiScale: LAPTOP_UI_SCALE,
      pointerScale: LAPTOP_POINTER_SCALE,
    });
  });

  it("computes screen-relative dwell radius and grace period for phone and laptop", () => {
    const laptop = { kind: "laptop" };
    const phone = { kind: "phone" };

    expect(dwellRadiusPx(laptop, 1280, 800)).toBe(40);
    expect(dwellRadiusPx(laptop, 390, 844)).toBe(40);
    expect(dwellGraceMs(laptop)).toBe(300);

    // 390 x 844: 0.08 * 390 = 31.2 -> clamped to min 40
    expect(dwellRadiusPx(phone, 390, 844)).toBe(40);
    // 600 x 900: 0.08 * 600 = 48
    expect(dwellRadiusPx(phone, 600, 900)).toBeCloseTo(48);
    // 1080 x 2340: 0.08 * 1080 = 86.4
    expect(dwellRadiusPx(phone, 1080, 2340)).toBeCloseTo(86.4);
    expect(dwellGraceMs(phone)).toBe(500);
  });
});
