export const DOT_DURATION_MS = 2500;
export const CAPTURE_START_MS = 1000;
export const HOLD_DURATION_MS = 3000;

// Builds the 9 target dot positions in a 3x3 grid with a 10% margin from each edge.
export function dotPositions(width, height) {
  const xs = [width * 0.1, width * 0.5, width * 0.9];
  const ys = [height * 0.1, height * 0.5, height * 0.9];
  const points = [];

  for (const y of ys) {
    for (const x of xs) {
      points.push({ x, y });
    }
  }

  return points;
}

// Returns true when sampleTime falls inside the 1000 ms to 2500 ms window for a dot.
export function isInCaptureWindow(sampleTime, dotStartTime) {
  return (
    sampleTime >= dotStartTime + CAPTURE_START_MS &&
    sampleTime < dotStartTime + DOT_DURATION_MS
  );
}

// Returns true when a tracker sample has positive confidence and finite yaw and pitch.
export function isUsableSample(sample) {
  return Boolean(
    sample &&
      sample.confidence > 0 &&
      Number.isFinite(sample.yaw) &&
      Number.isFinite(sample.pitch)
  );
}

// Filters tracker samples to usable {yaw, pitch} pairs recorded during any dot capture window.
export function collectStepA(samples, dotStartTimes) {
  if (!Array.isArray(samples) || !Array.isArray(dotStartTimes)) {
    return [];
  }
  const output = [];

  for (const sample of samples) {
    if (!isUsableSample(sample)) {
      continue;
    }
    const inWindow = dotStartTimes.some((start) =>
      isInCaptureWindow(sample.timestamp, start)
    );
    if (inWindow) {
      output.push({ yaw: sample.yaw, pitch: sample.pitch });
    }
  }

  return output;
}

// Filters tracker samples to usable {yaw, pitch} pairs recorded during the hold-still step.
export function collectStepB(samples, holdStartTime) {
  if (!Array.isArray(samples) || !Number.isFinite(holdStartTime)) {
    return [];
  }
  const output = [];

  for (const sample of samples) {
    if (!isUsableSample(sample)) {
      continue;
    }
    if (
      sample.timestamp >= holdStartTime &&
      sample.timestamp < holdStartTime + HOLD_DURATION_MS
    ) {
      output.push({ yaw: sample.yaw, pitch: sample.pitch });
    }
  }

  return output;
}
