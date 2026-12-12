import { describe, expect, it } from "vitest";
import {
  THEME_KEY,
  detectSystemTheme,
  readSavedTheme,
  resolveInitialTheme,
  toggleThemeValue,
  writeTheme,
} from "../settings/theme.js";

// Creates a minimal in-memory localStorage replacement for tests.
function createFakeStorage(initial = {}) {
  const store = { ...initial };
  return {
    getItem(key) {
      return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null;
    },
    setItem(key, value) {
      store[key] = String(value);
    },
  };
}

describe("theme settings", () => {
  it("reads and writes valid theme choices under sanket.theme", () => {
    const storage = createFakeStorage();
    expect(readSavedTheme(storage)).toBeNull();

    writeTheme("light", storage);
    expect(storage.getItem(THEME_KEY)).toBe("light");
    expect(readSavedTheme(storage)).toBe("light");

    writeTheme("dark", storage);
    expect(readSavedTheme(storage)).toBe("dark");
  });

  it("ignores invalid stored values and handles throwing storage safely", () => {
    const badValueStorage = createFakeStorage({ [THEME_KEY]: "sepia" });
    expect(readSavedTheme(badValueStorage)).toBeNull();

    const throwingStorage = {
      getItem() {
        throw new Error("blocked");
      },
      setItem() {
        throw new Error("blocked");
      },
    };
    expect(readSavedTheme(throwingStorage)).toBeNull();
    expect(() => writeTheme("light", throwingStorage)).not.toThrow();
  });

  it("follows prefers-color-scheme when no theme is saved and defaults to dark", () => {
    const lightWin = {
      matchMedia: (q) => ({ matches: q === "(prefers-color-scheme: light)" }),
    };
    const darkWin = {
      matchMedia: (q) => ({ matches: q === "(prefers-color-scheme: dark)" }),
    };
    const emptyWin = {};

    expect(detectSystemTheme(lightWin)).toBe("light");
    expect(detectSystemTheme(darkWin)).toBe("dark");
    expect(detectSystemTheme(emptyWin)).toBe("dark");
  });

  it("prefers saved theme over system theme and falls back when storage is empty", () => {
    const storage = createFakeStorage({ [THEME_KEY]: "dark" });
    const lightWin = {
      matchMedia: (q) => ({ matches: q === "(prefers-color-scheme: light)" }),
    };

    expect(resolveInitialTheme({ storage, win: lightWin })).toBe("dark");
    expect(
      resolveInitialTheme({ storage: createFakeStorage(), win: lightWin })
    ).toBe("light");
  });

  it("toggles cleanly between dark and light", () => {
    expect(toggleThemeValue("dark")).toBe("light");
    expect(toggleThemeValue("light")).toBe("dark");
  });
});
