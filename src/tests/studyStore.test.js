import { describe, expect, it } from "vitest";
import {
  clearConsentFor,
  clearStudyStateFor,
  clearSusFor,
  hasConsent,
  loadStudyState,
  loadSusScoresFor,
  saveConsent,
  saveStudyState,
  saveSusScore,
} from "../study/studyStore.js";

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

describe("studyStore", () => {
  it("saves, reads, and clears consent per participant", () => {
    const storage = createFakeStorage();
    expect(hasConsent("P01", storage)).toBe(false);

    saveConsent("P01", storage);
    expect(hasConsent("P01", storage)).toBe(true);
    expect(hasConsent("P02", storage)).toBe(false);

    clearConsentFor("P01", storage);
    expect(hasConsent("P01", storage)).toBe(false);
  });

  it("saves, resumes, and clears study state per participant and device", () => {
    const storage = createFakeStorage();
    const state = {
      participantId: "P01",
      device: "laptop",
      completedBlocks: [1],
      susDone: false,
      includeDimBlocks: true,
      includeMouseBaseline: false,
    };

    saveStudyState(state, storage);
    expect(loadStudyState("P01", "laptop", storage)).toEqual(state);
    expect(loadStudyState("P01", "phone", storage)).toBeNull();

    clearStudyStateFor("P01", storage);
    expect(loadStudyState("P01", "laptop", storage)).toBeNull();
  });

  it("saves, updates, and clears SUS scores per participant", () => {
    const storage = createFakeStorage();
    saveSusScore(
      { participantId: "P01", device: "laptop", sus: 80, date: "2026-12-15" },
      storage
    );
    saveSusScore(
      { participantId: "P02", device: "laptop", sus: 70, date: "2026-12-15" },
      storage
    );

    expect(loadSusScoresFor("P01", storage)).toHaveLength(1);
    clearSusFor("P01", storage);
    expect(loadSusScoresFor("P01", storage)).toHaveLength(0);
    expect(loadSusScoresFor("P02", storage)).toHaveLength(1);
  });
});
