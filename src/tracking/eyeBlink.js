// MediaPipe face-mesh point numbers for eye corners and upper/lower eyelids.
const RIGHT_OUTER = 33;
const RIGHT_INNER = 133;
const RIGHT_UPPER = 159;
const RIGHT_LOWER = 145;

const LEFT_INNER = 362;
const LEFT_OUTER = 263;
const LEFT_UPPER = 386;
const LEFT_LOWER = 374;

// Computes the vertical-to-horizontal Eye Aspect Ratio for one eye, or null if invalid.
function singleEyeRatio(outer, inner, upper, lower) {
  if (!outer || !inner || !upper || !lower) {
    return null;
  }
  const horizontal = Math.hypot(inner.x - outer.x, inner.y - outer.y);
  if (horizontal < 0.001) {
    return null;
  }
  const vertical = Math.hypot(upper.x - lower.x, upper.y - lower.y);
  return vertical / horizontal;
}

// Computes the average Eye Aspect Ratio (EAR) across both eyes from face landmarks.
export function computeEyeAspectRatio(landmarks) {
  if (!Array.isArray(landmarks) || landmarks.length === 0) {
    return null;
  }

  const right = singleEyeRatio(
    landmarks[RIGHT_OUTER],
    landmarks[RIGHT_INNER],
    landmarks[RIGHT_UPPER],
    landmarks[RIGHT_LOWER]
  );
  const left = singleEyeRatio(
    landmarks[LEFT_OUTER],
    landmarks[LEFT_INNER],
    landmarks[LEFT_UPPER],
    landmarks[LEFT_LOWER]
  );

  if (right === null && left === null) {
    return null;
  }
  if (right !== null && left !== null) {
    return (right + left) / 2;
  }
  return right !== null ? right : left;
}
