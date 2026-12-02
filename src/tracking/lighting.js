export const DIM_LIGHT_THRESHOLD = 70;
const SAMPLE_WIDTH = 64;
const SAMPLE_HEIGHT = 48;

// Computes the mean luma (0 to 255) from an RGBA pixel array.
export function computeMeanLuma(rgbaData) {
  if (!rgbaData || rgbaData.length < 4) {
    return 0;
  }

  let totalLuma = 0;
  const pixelCount = Math.floor(rgbaData.length / 4);

  for (let i = 0; i < pixelCount * 4; i += 4) {
    const r = rgbaData[i];
    const g = rgbaData[i + 1];
    const b = rgbaData[i + 2];
    totalLuma += 0.299 * r + 0.587 * g + 0.114 * b;
  }

  return totalLuma / pixelCount;
}

// Classifies a brightness value as "dim" or "normal", or null if not sampled.
export function classifyLighting(brightness) {
  if (brightness === null || brightness === undefined || Number.isNaN(brightness)) {
    return null;
  }
  return brightness < DIM_LIGHT_THRESHOLD ? "dim" : "normal";
}

// Returns "dim", "normal", or null for a sampled brightness value.
export function getLightingCondition(brightness) {
  return classifyLighting(brightness);
}

// Adjusts smoothing alpha in dim light when lighting mode is "on" without mutating input settings.
export function adjustSettingsForLighting(settings, condition, lightingMode) {
  const copy = { ...settings };
  if (lightingMode === "on" && condition === "dim") {
    copy.alpha = Math.max(0.08, copy.alpha - 0.1);
  }
  return copy;
}

// Creates a reusable 64x48 canvas sampler that measures video frame brightness.
export function createBrightnessSampler() {
  const canvas = document.createElement("canvas");
  canvas.width = SAMPLE_WIDTH;
  canvas.height = SAMPLE_HEIGHT;
  const context = canvas.getContext("2d", { willReadFrequently: true });

  // Draws the current video frame onto a small canvas and returns its mean luma.
  return function sampleBrightness(videoElement) {
    if (!context || !videoElement || videoElement.videoWidth === 0) {
      return null;
    }
    context.drawImage(videoElement, 0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT);
    const frame = context.getImageData(0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT);
    return computeMeanLuma(frame.data);
  };
}
