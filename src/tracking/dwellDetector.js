// Computes Euclidean distance between two screen points.
function distanceBetween(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// Creates a stateful dwell-click detector using radius, dwellMs, re-arm distance, and jitter grace period.
export function createDwellDetector({
  radius = 40,
  dwellMs = 1000,
  rearmDistance = 60,
  graceMs = 300,
} = {}) {
  let activeDwellMs = Math.max(1, dwellMs);
  let anchor = null;
  let anchorTime = 0;
  let lastInsideTime = 0;
  let lastProgress = 0;
  let armed = true;
  let fired = false;
  let lastClick = null;

  // Resets all dwell tracking state back to idle and armed.
  function reset() {
    anchor = null;
    anchorTime = 0;
    lastInsideTime = 0;
    lastProgress = 0;
    armed = true;
    fired = false;
    lastClick = null;
  }

  // Updates the dwell duration in milliseconds without clearing current state.
  function setDwellMs(nextDwellMs) {
    activeDwellMs = Math.max(1, nextDwellMs);
  }

  // Advances dwell state with the latest pointer position and timestamp.
  function update(point, timestamp) {
    if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) {
      return { progress: 0, clicked: false };
    }

    if (!armed) {
      if (lastClick && distanceBetween(point, lastClick) >= rearmDistance) {
        armed = true;
        anchor = { x: point.x, y: point.y };
        anchorTime = timestamp;
        lastInsideTime = timestamp;
        lastProgress = 0;
        fired = false;
      }
      return { progress: 0, clicked: false };
    }

    if (!anchor) {
      anchor = { x: point.x, y: point.y };
      anchorTime = timestamp;
      lastInsideTime = timestamp;
      lastProgress = 0;
      fired = false;
      return { progress: 0, clicked: false };
    }

    if (distanceBetween(point, anchor) <= radius) {
      lastInsideTime = timestamp;
      const elapsed = Math.max(0, timestamp - anchorTime);
      const progress = Math.min(1, elapsed / activeDwellMs);
      lastProgress = progress;

      if (progress >= 1 && !fired) {
        fired = true;
        lastClick = { x: point.x, y: point.y };
        armed = false;
        anchor = null;
        lastProgress = 0;
        return {
          progress: 1,
          clicked: true,
          x: point.x,
          y: point.y,
        };
      }

      return { progress, clicked: false };
    }

    if (timestamp - lastInsideTime < graceMs) {
      return { progress: lastProgress, clicked: false };
    }

    anchor = { x: point.x, y: point.y };
    anchorTime = timestamp;
    lastInsideTime = timestamp;
    lastProgress = 0;
    fired = false;
    return { progress: 0, clicked: false };
  }

  return { update, reset, setDwellMs };
}
