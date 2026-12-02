import { describe, expect, it } from "vitest";
import {
  loadParticipantCode,
  normalizeParticipantCode,
  saveParticipantCode,
} from "../study/participant.js";

// Creates a minimal in-memory localStorage stub for unit tests.
function createFakeStorage() {
  const data = {};
  return {
    getItem(key) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null;
    },
    setItem(key, value) {
      data[key] = String(value);
    },
  };
}

describe("participant", () => {
  it("normalizes participant codes and defaults empty input to P00", () => {
    expect(normalizeParticipantCode(" p03 ")).toBe("P03");
    expect(normalizeParticipantCode("")).toBe("P00");
    expect(normalizeParticipantCode("   ")).toBe("P00");
    expect(normalizeParticipantCode(null)).toBe("P00");
  });

  it("saves and loads the last participant code", () => {
    const storage = createFakeStorage();
    expect(loadParticipantCode(storage)).toBe("P00");

    saveParticipantCode("p07", storage);
    expect(loadParticipantCode(storage)).toBe("P07");
  });
});
