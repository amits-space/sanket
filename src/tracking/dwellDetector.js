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
  let activeRadius = Math.max(1, radius);
  let activeDwellMs = Math.max(1, dwellMs);
  let activeGraceMs = Math.max(0, graceMs);
  let anchor = null;
  let anchorTime = 0;
  let lastInsideTime = 0;
  let lastProgress = 0;
  let maxDrift = 0;
  let armed = true;
  let fired = false;
  let lastClick = null;

  // Resets all dwell tracking state back to idle and armed.
  function reset() {
    anchor = null;
    anchorTime = 0;
    lastInsideTime = 0;
    lastProgress = 0;
    maxDrift = 0;
    armed = true;
    fired = false;
    lastClick = null;
  }

  // Updates the dwell duration in milliseconds without clearing current state.
  function setDwellMs(nextDwellMs) {
    activeDwellMs = Math.max(1, nextDwellMs);
  }

  // Updates the dwell radius and grace period without resetting active dwell state.
  function setConfig({ radius: nextRadius, graceMs: nextGraceMs } = {}) {
    if (Number.isFinite(nextRadius)) {
      activeRadius = Math.max(1, nextRadius);
    }
    if (Number.isFinite(nextGraceMs)) {
      activeGraceMs = Math.max(0, nextGraceMs);
    }
  }

  // Marks an external click (such as mouth click) so dwell must re-arm before firing again.
  function markClickAt(point) {
    if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) {
      return;
    }
    fired = true;
    lastClick = { x: point.x, y: point.y };
    armed = false;
    anchor = null;
    lastProgress = 0;
    maxDrift = 0;
  }

  // Returns the pixel distance between the given point and the current dwell anchor, or null.
  function getAnchorDistance(point) {
    if (
      !anchor ||
      !point ||
      !Number.isFinite(point.x) ||
      !Number.isFinite(point.y)
    ) {
      return null;
    }
    return distanceBetween(point, anchor);
  }

  // Returns the largest distance from the anchor observed during the current dwell, or null.
  function getMaxDrift() {
    return anchor ? maxDrift : null;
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
        maxDrift = 0;
        fired = false;
      }
      return { progress: 0, clicked: false };
    }

    if (!anchor) {
      anchor = { x: point.x, y: point.y };
      anchorTime = timestamp;
      lastInsideTime = timestamp;
      lastProgress = 0;
      maxDrift = 0;
      fired = false;
      return { progress: 0, clicked: false };
    }

    const distance = distanceBetween(point, anchor);
    maxDrift = Math.max(maxDrift, distance);

    if (distance <= activeRadius) {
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
        maxDrift = 0;
        return {
          progress: 1,
          clicked: true,
          x: point.x,
          y: point.y,
        };
      }

      return { progress, clicked: false };
    }

    if (timestamp - lastInsideTime < activeGraceMs) {
      return { progress: lastProgress, clicked: false };
    }

    anchor = { x: point.x, y: point.y };
    anchorTime = timestamp;
    lastInsideTime = timestamp;
    lastProgress = 0;
    maxDrift = 0;
    fired = false;
    return { progress: 0, clicked: false };
  }

  return {
    update,
    reset,
    setDwellMs,
    setConfig,
    markClickAt,
    getAnchorDistance,
    getMaxDrift,
  };
}
