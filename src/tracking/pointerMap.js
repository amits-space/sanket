import { DEFAULT_SETTINGS } from "../settings/defaults.js";

// Keeps a number inside a min and max.
function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

// Blends the new position with the previous one so the pointer does not jump.
function smoothValue(previous, current, alpha) {
  return previous * (1 - alpha) + current * alpha;
}

// Converts yaw and pitch into a smoothed pixel position on the screen using settings.
export function mapToScreen(
  pose,
  previousPointer,
  settings,
  screenWidth,
  screenHeight
) {
  const activeSettings = settings || DEFAULT_SETTINGS;
  const centerYaw = activeSettings.centerYaw ?? DEFAULT_SETTINGS.centerYaw;
  const centerPitch = activeSettings.centerPitch ?? DEFAULT_SETTINGS.centerPitch;
  const rangeYaw = Math.max(0.001, activeSettings.rangeYaw ?? DEFAULT_SETTINGS.rangeYaw);
  const rangePitch = Math.max(0.001, activeSettings.rangePitch ?? DEFAULT_SETTINGS.rangePitch);
  const alpha = clamp(activeSettings.alpha ?? DEFAULT_SETTINGS.alpha, 0, 1);
  const deadZone = Math.max(0, activeSettings.deadZone ?? DEFAULT_SETTINGS.deadZone);

  const normalizedX = clamp((pose.yaw - centerYaw) / rangeYaw, -1, 1);
  const normalizedY = clamp((pose.pitch - centerPitch) / rangePitch, -1, 1);

  const targetX = ((normalizedX + 1) / 2) * screenWidth;
  // Screen y grows downward, so a positive pitch (looking up) maps toward the top.
  const targetY = ((1 - normalizedY) / 2) * screenHeight;

  const prevX = previousPointer ? previousPointer.x : screenWidth / 2;
  const prevY = previousPointer ? previousPointer.y : screenHeight / 2;

  const smoothedX = smoothValue(prevX, targetX, alpha);
  const smoothedY = smoothValue(prevY, targetY, alpha);

  if (
    Math.abs(smoothedX - prevX) < deadZone &&
    Math.abs(smoothedY - prevY) < deadZone
  ) {
    return { x: prevX, y: prevY };
  }

  return { x: smoothedX, y: smoothedY };
}
