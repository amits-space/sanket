import { describe, expect, it } from "vitest";
import {
  getDefaultMenuOpen,
  MENU_STORAGE_KEY,
  readMenuOpen,
  writeMenuOpen,
} from "../settings/menuState.js";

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

describe("menuState", () => {
  it("defaults to closed on phone and open on laptop", () => {
    expect(getDefaultMenuOpen("phone")).toBe(false);
    expect(getDefaultMenuOpen("laptop")).toBe(true);
  });

  it("uses the saved choice when present", () => {
    const storage = createFakeStorage();
    writeMenuOpen(true, storage);
    expect(readMenuOpen(storage, "phone")).toBe(true);

    writeMenuOpen(false, storage);
    expect(readMenuOpen(storage, "laptop")).toBe(false);
  });

  it("falls back to device default when storage is empty or invalid", () => {
    const storage = createFakeStorage();
    expect(readMenuOpen(storage, "phone")).toBe(false);
    expect(readMenuOpen(storage, "laptop")).toBe(true);

    storage.setItem(MENU_STORAGE_KEY, "not-a-boolean");
    expect(readMenuOpen(storage, "phone")).toBe(false);
    expect(readMenuOpen(storage, "laptop")).toBe(true);
  });
});
