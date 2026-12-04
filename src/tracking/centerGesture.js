export const BLINK_CLOSE_THRESHOLD = 0.2;
export const BLINK_OPEN_THRESHOLD = 0.23;
export const REQUIRED_BLINKS = 3;

// Creates a detector that recognises three deliberate blinks within a time window to re-centre the pointer.
export function createCenterGestureDetector({
  closeThreshold = BLINK_CLOSE_THRESHOLD,
  openThreshold = BLINK_OPEN_THRESHOLD,
  requiredBlinks = REQUIRED_BLINKS,
  windowMs = 3000,
  maxBlinkMs = 800,
  cooldownMs = 2000,
} = {}) {
  let eyesClosed = false;
  let closedAt = 0;
  let blinkTimes = [];
  let cooldownUntil = -Infinity;

  // Resets all in-progress blink counts and eye-closure state.
  function reset() {
    eyesClosed = false;
    closedAt = 0;
    blinkTimes = [];
  }

  // Updates eye state from sample.ear and returns { recognised, step }.
  function update(sample, timestamp) {
    if (
      !sample ||
      sample.confidence <= 0 ||
      !Number.isFinite(sample.ear)
    ) {
      return { recognised: false, step: blinkTimes.length };
    }

    if (timestamp < cooldownUntil) {
      return { recognised: false, step: 0 };
    }

    // Drop old blinks outside the active time window.
    blinkTimes = blinkTimes.filter((t) => timestamp - t <= windowMs);

    if (!eyesClosed) {
      if (sample.ear < closeThreshold) {
        eyesClosed = true;
        closedAt = timestamp;
      }
      return { recognised: false, step: blinkTimes.length };
    }

    if (sample.ear >= openThreshold) {
      const closedDuration = timestamp - closedAt;
      eyesClosed = false;
      closedAt = 0;

      if (closedDuration <= maxBlinkMs) {
        blinkTimes.push(timestamp);
        if (blinkTimes.length >= requiredBlinks) {
          cooldownUntil = timestamp + cooldownMs;
          reset();
          return { recognised: true };
        }
      }
    }

    return { recognised: false, step: blinkTimes.length };
  }

  return { update, reset };
}
