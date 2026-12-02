import { describe, expect, it } from "vitest";
import { getInstallHint } from "../pwa/installHint.js";

describe("getInstallHint", () => {
  it("returns none when already running standalone", () => {
    expect(
      getInstallHint({ isStandalone: true, isIos: true, hasPrompt: true })
    ).toBe("none");
  });

  it("returns prompt when beforeinstallprompt is available and not standalone", () => {
    expect(
      getInstallHint({ isStandalone: false, isIos: false, hasPrompt: true })
    ).toBe("prompt");
  });

  it("returns ios when on iOS Safari without an install prompt event", () => {
    expect(
      getInstallHint({ isStandalone: false, isIos: true, hasPrompt: false })
    ).toBe("ios");
  });

  it("returns none when neither prompt nor iOS applies", () => {
    expect(
      getInstallHint({ isStandalone: false, isIos: false, hasPrompt: false })
    ).toBe("none");
  });
});
