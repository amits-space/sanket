export const GESTURE_RANGE_FRACTION = 0.5;

// Creates a detector for the deliberate LEFT, RIGHT, UP, DOWN head re-centre gesture.
export function createCenterGestureDetector({
  thresholdYaw = 0.15,
  thresholdPitch = 0.15,
  windowMs = 3000,
  cooldownMs = 2000,
} = {}) {
  let activeThresholdYaw = Math.max(0.01, thresholdYaw);
  let activeThresholdPitch = Math.max(0.01, thresholdPitch);
  let neutral = null;
  let step = 0;
  let gestureStartTime = 0;
  let cooldownUntil = -Infinity;

  // Resets the in-progress gesture sequence back to idle.
  function reset() {
    neutral = null;
    step = 0;
    gestureStartTime = 0;
  }

  // Updates the yaw and pitch thresholds when active pointer settings change.
  function setThresholds({ thresholdYaw: nextYaw, thresholdPitch: nextPitch }) {
    if (Number.isFinite(nextYaw)) {
      activeThresholdYaw = Math.max(0.01, nextYaw);
    }
    if (Number.isFinite(nextPitch)) {
      activeThresholdPitch = Math.max(0.01, nextPitch);
    }
  }

  // Checks one sample against the LEFT -> RIGHT -> UP -> DOWN sequence and returns status.
  function update(sample, timestamp) {
    if (
      !sample ||
      sample.confidence <= 0 ||
      !Number.isFinite(sample.yaw) ||
      !Number.isFinite(sample.pitch)
    ) {
      return { recognised: false, step };
    }

    if (timestamp < cooldownUntil) {
      return { recognised: false, step: 0 };
    }

    if (step > 0 && timestamp - gestureStartTime > windowMs) {
      reset();
      return { recognised: false, step: 0 };
    }

    if (!neutral) {
      neutral = { yaw: sample.yaw, pitch: sample.pitch };
      return { recognised: false, step: 0 };
    }

    const dyaw = sample.yaw - neutral.yaw;
    const dpitch = sample.pitch - neutral.pitch;

    const isLeft = dyaw < -activeThresholdYaw;
    const isRight = dyaw > activeThresholdYaw;
    const isUp = dpitch > activeThresholdPitch;
    const isDown = dpitch < -activeThresholdPitch;

    if (step === 0) {
      if (isLeft && !isUp && !isDown) {
        step = 1;
        gestureStartTime = timestamp;
      }
      return { recognised: false, step };
    }

    if (step === 1) {
      if (isUp || isDown) {
        step = 0;
        gestureStartTime = 0;
        return { recognised: false, step: 0 };
      }
      if (isRight) {
        step = 2;
      }
      return { recognised: false, step };
    }

    if (step === 2) {
      if (isLeft || isDown) {
        step = 0;
        gestureStartTime = 0;
        return { recognised: false, step: 0 };
      }
      if (isUp) {
        step = 3;
      }
      return { recognised: false, step };
    }

    if (step === 3) {
      if (isLeft || isRight) {
        step = 0;
        gestureStartTime = 0;
        return { recognised: false, step: 0 };
      }
      if (isDown) {
        cooldownUntil = timestamp + cooldownMs;
        reset();
        return { recognised: true };
      }
      return { recognised: false, step };
    }

    return { recognised: false, step };
  }

  return { update, reset, setThresholds };
}
