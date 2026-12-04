import { describe, expect, it } from "vitest";
import {
  appendTrial,
  clearTrialsFor,
  loadTrials,
  loadTrialsFor,
  TRIALS_STORAGE_KEY,
} from "../study/trialLogger.js";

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

describe("trialLogger", () => {
  it("appends, loads, filters, and clears trials per participant", () => {
    const storage = createFakeStorage();
    appendTrial({ participantId: "P01", trialIndex: 0, hit: true }, storage);
    appendTrial({ participantId: "P02", trialIndex: 0, hit: false }, storage);
    appendTrial({ participantId: "P01", trialIndex: 1, hit: true }, storage);

    expect(loadTrials(storage)).toHaveLength(3);
    expect(loadTrialsFor("P01", storage)).toHaveLength(2);
    expect(loadTrialsFor("P02", storage)).toHaveLength(1);

    clearTrialsFor("P01", storage);
    expect(loadTrials(storage)).toHaveLength(1);
    expect(loadTrialsFor("P01", storage)).toHaveLength(0);
  });

  it("returns an empty list when stored JSON is invalid", () => {
    const storage = createFakeStorage();
    storage.setItem(TRIALS_STORAGE_KEY, "{broken json");
    expect(loadTrials(storage)).toEqual([]);

    storage.setItem(TRIALS_STORAGE_KEY, JSON.stringify({ not: "an-array" }));
    expect(loadTrials(storage)).toEqual([]);
  });
});
