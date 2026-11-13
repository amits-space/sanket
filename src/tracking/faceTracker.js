import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";

const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm";
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

// Loads the MediaPipe face model so each video frame can be scanned for one face.
export async function loadFaceLandmarker() {
  const fileset = await FilesetResolver.forVisionTasks(WASM_URL);
  const baseOptions = {
    modelAssetPath: MODEL_URL,
  };
  const shared = {
    runningMode: "VIDEO",
    numFaces: 1,
  };

  try {
    return await FaceLandmarker.createFromOptions(fileset, {
      ...shared,
      baseOptions: { ...baseOptions, delegate: "GPU" },
    });
  } catch {
    // Some computers cannot start the GPU build. The CPU build still detects the face.
    return await FaceLandmarker.createFromOptions(fileset, {
      ...shared,
      baseOptions: { ...baseOptions, delegate: "CPU" },
    });
  }
}

// Runs face detection on one video frame and returns that face's landmarks, or null.
export function detectFaceLandmarks(landmarker, video, timestamp) {
  const result = landmarker.detectForVideo(video, timestamp);
  const landmarks = result && result.faceLandmarks && result.faceLandmarks[0];

  if (!landmarks || landmarks.length === 0) {
    return null;
  }

  return landmarks;
}
