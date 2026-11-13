// MediaPipe face-mesh point numbers used for this simple pose estimate.
// Forehead (10) and chin (152) are named here for later weeks.
// This week's math only needs the nose and the two outer eye corners.
const NOSE_TIP = 1;
const LEFT_EYE_OUTER = 33;
const RIGHT_EYE_OUTER = 263;

// Estimates yaw and pitch by measuring how far the nose sits from the midpoint between the eyes.
export function computeHeadPose(landmarks) {
  const noseTip = landmarks[NOSE_TIP];
  const leftEye = landmarks[LEFT_EYE_OUTER];
  const rightEye = landmarks[RIGHT_EYE_OUTER];

  if (!noseTip || !leftEye || !rightEye) {
    return { yaw: 0, pitch: 0 };
  }

  const eyeMidX = (leftEye.x + rightEye.x) / 2;
  const eyeMidY = (leftEye.y + rightEye.y) / 2;
  const eyeDistance = Math.hypot(rightEye.x - leftEye.x, rightEye.y - leftEye.y);

  if (eyeDistance < 0.001) {
    return { yaw: 0, pitch: 0 };
  }

  // Flip yaw because the preview is mirrored, so a right turn stays a right turn.
  const yaw = -((noseTip.x - eyeMidX) / eyeDistance);
  // Flip pitch because image y grows downward, so looking up becomes positive.
  const pitch = -((noseTip.y - eyeMidY) / eyeDistance);

  return { yaw, pitch };
}
