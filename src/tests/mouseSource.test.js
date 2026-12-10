import { describe, expect, it, vi } from "vitest";
import { buildMouseSample, createMouseSource } from "../tracking/mouseSource.js";

describe("mouseSource", () => {
  it("builds a tracker-shaped sample with zero yaw and pitch", () => {
    expect(buildMouseSample(320, 240, 1500)).toEqual({
      x: 320,
      y: 240,
      yaw: 0,
      pitch: 0,
      confidence: 1,
      brightness: null,
      timestamp: 1500,
    });
  });

  it("emits samples on pointermove and cleans up on stop()", () => {
    const listeners = {};
    const fakeTarget = {
      addEventListener(type, fn) {
        listeners[type] = fn;
      },
      removeEventListener(type, fn) {
        if (listeners[type] === fn) {
          delete listeners[type];
        }
      },
    };
    const onFrame = vi.fn();

    const stop = createMouseSource(fakeTarget, onFrame);
    expect(typeof listeners.pointermove).toBe("function");

    listeners.pointermove({ clientX: 120, clientY: 260 });
    expect(onFrame).toHaveBeenCalledTimes(1);
    expect(onFrame.mock.calls[0][0]).toMatchObject({
      x: 120,
      y: 260,
      yaw: 0,
      pitch: 0,
      confidence: 1,
      brightness: null,
    });

    stop();
    expect(listeners.pointermove).toBeUndefined();
  });
});
