// Comfortable head-turn range. Values outside this are clamped to the screen edge.
export const YAW_MIN = -0.3;
export const YAW_MAX = 0.3;
export const PITCH_MIN = -0.3;
export const PITCH_MAX = 0.3;

// How quickly the pointer chases the new target. Lower is smoother, higher is snappier.
export const SMOOTHING_ALPHA = 0.25;

// Keeps a number inside a min and max.
function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

// Converts a value inside a range into a 0-to-1 number.
function rangeToUnit(value, min, max) {
  const clamped = clamp(value, min, max);
  return (clamped - min) / (max - min);
}

// Blends the new position with the previous one so the pointer does not jump.
function smoothValue(previous, current, alpha) {
  return previous * (1 - alpha) + current * alpha;
}

// Converts yaw and pitch into a smoothed pixel position on the screen.
export function mapToScreen(pose, previousPointer, screenWidth, screenHeight) {
  const xUnit = rangeToUnit(pose.yaw, YAW_MIN, YAW_MAX);
  const yUnit = rangeToUnit(pose.pitch, PITCH_MIN, PITCH_MAX);

  // Screen y grows downward, so a positive pitch (looking up) maps toward the top.
  const targetX = xUnit * screenWidth;
  const targetY = (1 - yUnit) * screenHeight;

  return {
    x: smoothValue(previousPointer.x, targetX, SMOOTHING_ALPHA),
    y: smoothValue(previousPointer.y, targetY, SMOOTHING_ALPHA),
  };
}
