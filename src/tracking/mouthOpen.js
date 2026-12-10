// MediaPipe Face Landmarker (478 points) indices for inner lips and mouth corners.
export const UPPER_LIP_INNER = 13;
export const LOWER_LIP_INNER = 14;
export const MOUTH_LEFT_CORNER = 61;
export const MOUTH_RIGHT_CORNER = 291;

// Computes the vertical-to-horizontal mouth-openness ratio from face landmarks, or null if invalid.
export function mouthOpenRatio(landmarks) {
  if (!Array.isArray(landmarks) || landmarks.length === 0) {
    return null;
  }

  const upper = landmarks[UPPER_LIP_INNER];
  const lower = landmarks[LOWER_LIP_INNER];
  const left = landmarks[MOUTH_LEFT_CORNER];
  const right = landmarks[MOUTH_RIGHT_CORNER];

  if (!upper || !lower || !left || !right) {
    return null;
  }

  const horizontal = Math.hypot(right.x - left.x, right.y - left.y);
  if (horizontal < 0.001) {
    return null;
  }

  const vertical = Math.hypot(lower.x - upper.x, lower.y - upper.y);
  return vertical / horizontal;
}
