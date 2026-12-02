// Keeps a number inside a min and max.
export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

// Computes the p-th percentile (0 to 100) using linear interpolation on sorted values.
export function percentile(values, p) {
  if (!Array.isArray(values) || values.length === 0) {
    throw new Error("Cannot compute percentile of an empty list.");
  }
  const sorted = [...values].sort((a, b) => a - b);
  if (sorted.length === 1) {
    return sorted[0];
  }

  const clampedP = clamp(p, 0, 100);
  const index = (clampedP / 100) * (sorted.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  const weight = index - lower;

  return sorted[lower] * (1 - weight) + sorted[upper] * weight;
}

// Returns the middle value of a list of numbers.
export function median(values) {
  return percentile(values, 50);
}

// Computes the population standard deviation (dividing by N) of a list of numbers.
export function standardDeviation(values) {
  if (!Array.isArray(values) || values.length === 0) {
    throw new Error("Cannot compute standard deviation of an empty list.");
  }
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
  const variance =
    values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

// Computes personalized pointer and dwell settings from Step A (movement) and Step B (hold still) samples.
export function computeCalibration(stepA, stepB) {
  if (!Array.isArray(stepA) || stepA.length < 30 || !Array.isArray(stepB) || stepB.length < 10) {
    throw new Error(
      "Not enough head movement was captured. Try again and keep the camera on your face."
    );
  }

  const yawsA = stepA.map((s) => s.yaw);
  const pitchesA = stepA.map((s) => s.pitch);
  const yawsB = stepB.map((s) => s.yaw);
  const pitchesB = stepB.map((s) => s.pitch);

  const centerYaw = median(yawsA);
  const centerPitch = median(pitchesA);

  const rangeYaw = Math.max(0.05, (percentile(yawsA, 95) - percentile(yawsA, 5)) / 2);
  const rangePitch = Math.max(
    0.05,
    (percentile(pitchesA, 95) - percentile(pitchesA, 5)) / 2
  );

  const jitter = (standardDeviation(yawsB) + standardDeviation(pitchesB)) / 2;
  const alpha = clamp(0.4 - 2 * jitter, 0.08, 0.4);
  const deadZone = clamp(jitter * 20, 1, 8);
  const dwellMs = clamp(1000 + 1500 * jitter, 700, 1500);

  return {
    centerYaw,
    centerPitch,
    rangeYaw,
    rangePitch,
    alpha,
    deadZone,
    dwellMs,
    jitter,
  };
}
