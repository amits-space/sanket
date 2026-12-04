import { describe, expect, it } from "vitest";
import { scoreSus, SUS_ITEMS } from "../metrics/sus.js";

describe("sus", () => {
  it("contains all 10 standard SUS items", () => {
    expect(SUS_ITEMS).toHaveLength(10);
  });

  it("scores a known example using standard odd/even arithmetic", () => {
    // Answers: [5, 1, 4, 2, 5, 2, 4, 1, 5, 2]
    // Odd items (1, 3, 5, 7, 9 -> indices 0, 2, 4, 6, 8): (5-1) + (4-1) + (5-1) + (4-1) + (5-1) = 4 + 3 + 4 + 3 + 4 = 18
    // Even items (2, 4, 6, 8, 10 -> indices 1, 3, 5, 7, 9): (5-1) + (5-2) + (5-2) + (5-1) + (5-2) = 4 + 3 + 3 + 4 + 3 = 17
    // Sum = 18 + 17 = 35 -> SUS = 35 * 2.5 = 87.5
    expect(scoreSus([5, 1, 4, 2, 5, 2, 4, 1, 5, 2])).toBe(87.5);

    // Best possible score [5, 1, 5, 1, 5, 1, 5, 1, 5, 1] -> 40 * 2.5 = 100
    expect(scoreSus([5, 1, 5, 1, 5, 1, 5, 1, 5, 1])).toBe(100);

    // Worst possible score [1, 5, 1, 5, 1, 5, 1, 5, 1, 5] -> 0 * 2.5 = 0
    expect(scoreSus([1, 5, 1, 5, 1, 5, 1, 5, 1, 5])).toBe(0);
  });

  it("throws when answers length is not 10 or values are out of range", () => {
    expect(() => scoreSus([5, 1, 5])).toThrow();
    expect(() => scoreSus([5, 1, 5, 1, 5, 1, 5, 1, 5, 0])).toThrow();
    expect(() => scoreSus([5, 1, 5, 1, 5, 1, 5, 1, 5, 6])).toThrow();
    expect(() => scoreSus([5, 1, 5, 1, 5, 1, 5, 1, 5, 3.5])).toThrow();
  });
});
