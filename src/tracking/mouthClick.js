export const DEFAULT_MOUTH_OPEN_THRESHOLD = 0.35;
export const DEFAULT_MOUTH_CLOSE_THRESHOLD = 0.25;
export const DEFAULT_MOUTH_MIN_OPEN_MS = 150;
export const DEFAULT_MOUTH_MAX_OPEN_MS = 800;
export const DEFAULT_MOUTH_COOLDOWN_MS = 1000;
export const SELECTION_DEDUP_MS = 300;

// Blocks a second selection (e.g., dwell right after mouth click) within minGapMs.
export function shouldAcceptSelection(
  lastSelectionTime,
  timestamp,
  minGapMs = SELECTION_DEDUP_MS
) {
  if (
    lastSelectionTime === null ||
    lastSelectionTime === undefined ||
    !Number.isFinite(lastSelectionTime)
  ) {
    return true;
  }
  return timestamp - lastSelectionTime > minGapMs;
}

// Creates a stateful mouth-open-and-close click detector with hysteresis, duration bounds, and cooldown.
export function createMouthClickDetector({
  openThreshold = DEFAULT_MOUTH_OPEN_THRESHOLD,
  closeThreshold = DEFAULT_MOUTH_CLOSE_THRESHOLD,
  minOpenMs = DEFAULT_MOUTH_MIN_OPEN_MS,
  maxOpenMs = DEFAULT_MOUTH_MAX_OPEN_MS,
  cooldownMs = DEFAULT_MOUTH_COOLDOWN_MS,
} = {}) {
  let isOpen = false;
  let openStartTime = 0;
  let waitingForClose = false;
  let cooldownUntil = -Infinity;

  // Resets all active mouth-open tracking state and cooldown.
  function reset() {
    isOpen = false;
    openStartTime = 0;
    waitingForClose = false;
    cooldownUntil = -Infinity;
  }

  // Processes one tracker sample and returns { clicked, open, openMs } (plus x, y when clicked).
  function update(sample, timestamp) {
    if (
      !sample ||
      sample.confidence <= 0 ||
      sample.mouth === null ||
      sample.mouth === undefined ||
      !Number.isFinite(sample.mouth)
    ) {
      reset();
      return { clicked: false, open: false, openMs: 0 };
    }

    if (timestamp < cooldownUntil) {
      return { clicked: false, open: false, openMs: 0 };
    }

    if (waitingForClose) {
      if (sample.mouth < closeThreshold) {
        waitingForClose = false;
      }
      return { clicked: false, open: false, openMs: 0 };
    }

    if (!isOpen) {
      if (sample.mouth > openThreshold) {
        isOpen = true;
        openStartTime = timestamp;
        return { clicked: false, open: true, openMs: 0 };
      }
      return { clicked: false, open: false, openMs: 0 };
    }

    const openMs = Math.max(0, timestamp - openStartTime);

    if (openMs > maxOpenMs) {
      isOpen = false;
      openStartTime = 0;
      waitingForClose = sample.mouth >= closeThreshold;
      return { clicked: false, open: false, openMs: 0 };
    }

    if (sample.mouth < closeThreshold) {
      isOpen = false;
      openStartTime = 0;
      if (openMs >= minOpenMs) {
        cooldownUntil = timestamp + cooldownMs;
        return {
          clicked: true,
          open: false,
          openMs,
          x: sample.x,
          y: sample.y,
        };
      }
      return { clicked: false, open: false, openMs };
    }

    return { clicked: false, open: true, openMs };
  }

  return { update, reset };
}
