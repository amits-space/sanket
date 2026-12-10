import { DEFAULT_SETTINGS } from "../settings/defaults.js";
import { detectFaceLandmarks, loadFaceLandmarker } from "./faceTracker.js";
import { computeEyeAspectRatio } from "./eyeBlink.js";
import { computeHeadPose } from "./headPose.js";
import { createBrightnessSampler } from "./lighting.js";
import { mouthOpenRatio } from "./mouthOpen.js";
import { mapToScreen } from "./pointerMap.js";

const BRIGHTNESS_INTERVAL_MS = 1000;

// Turns a camera or model failure into a short message for the page.
function cameraErrorMessage(error) {
  if (error && error.name === "NotAllowedError") {
    return "Camera permission was denied. Allow the camera in the browser to use Sanket.";
  }
  if (error && error.name === "NotFoundError") {
    return "No camera was found on this device.";
  }
  if (error && error.name === "NotReadableError") {
    return "The camera is already in use by another app.";
  }
  if (error && error.name === "OverconstrainedError") {
    return "The requested camera could not be opened with current settings.";
  }
  if (error && error.message) {
    return error.message;
  }
  return "The camera could not be started.";
}

// Finds a video device matching the user-chosen name.
function findCameraDevice(devices, preferredName) {
  if (!devices || devices.length === 0 || !preferredName) {
    return null;
  }
  const target = preferredName.trim().toLowerCase();
  if (!target) {
    return null;
  }

  const exact = devices.find(
    (d) => d.kind === "videoinput" && d.label.trim().toLowerCase() === target
  );
  if (exact) {
    return exact;
  }

  const substring = devices.find(
    (d) => d.kind === "videoinput" && d.label.toLowerCase().includes(target)
  );
  return substring || null;
}

// Opens the front-facing camera by default, or a named camera only if the user chose one.
async function getCameraStream(preferredName = "") {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error(
      "Camera access is unavailable. Open this app over HTTPS or localhost."
    );
  }

  const defaultStream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: "user" },
    audio: false,
  });

  const devices = await navigator.mediaDevices.enumerateDevices();
  const videoDevices = devices.filter((d) => d.kind === "videoinput");
  const matched = findCameraDevice(videoDevices, preferredName);

  if (matched && matched.deviceId) {
    const track = defaultStream.getVideoTracks()[0];
    const trackSettings = track ? track.getSettings() : null;
    if (trackSettings && trackSettings.deviceId === matched.deviceId) {
      return {
        stream: defaultStream,
        activeDevice: matched,
        videoDevices,
      };
    }

    try {
      const namedStream = await navigator.mediaDevices.getUserMedia({
        video: { deviceId: { exact: matched.deviceId } },
        audio: false,
      });
      defaultStream.getTracks().forEach((t) => t.stop());
      return {
        stream: namedStream,
        activeDevice: matched,
        videoDevices,
      };
    } catch {
      // Keep the front-facing default stream if the named camera cannot be opened.
    }
  }

  const track = defaultStream.getVideoTracks()[0];
  const trackSettings = track ? track.getSettings() : null;
  const activeDevice =
    videoDevices.find(
      (d) => trackSettings && d.deviceId === trackSettings.deviceId
    ) ||
    videoDevices[0] ||
    null;

  return {
    stream: defaultStream,
    activeDevice,
    videoDevices,
  };
}

// Starts the camera and face loop, calls onFrame for each sample, and returns a stop function.
export function createPointerStream(videoElement, onFrame, options = {}) {
  const preferredCamera =
    typeof options === "string"
      ? options
      : options?.preferredCamera ?? "";
  const onCameraReady =
    typeof options === "object" ? options?.onCameraReady : null;
  let currentSettings =
    (typeof options === "object" && options?.settings) || DEFAULT_SETTINGS;

  let stopped = false;
  let rafId = 0;
  let lastVideoTime = -1;
  let lastDetectTime = -1;
  let lastBrightnessTime = -BRIGHTNESS_INTERVAL_MS;
  let landmarker = null;
  let mediaStream = null;
  let lastYaw = 0;
  let lastPitch = 0;
  const sampleBrightness = createBrightnessSampler();

  const previousPointer = {
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
  };

  // Reads one new video frame, updates the pointer, and sends the sample to the page.
  function processFrame() {
    if (videoElement.readyState < 2 || videoElement.videoWidth === 0) {
      return;
    }
    if (videoElement.currentTime === lastVideoTime) {
      return;
    }

    lastVideoTime = videoElement.currentTime;

    // MediaPipe requires each detect call to use a later timestamp than the one before.
    let timestamp = performance.now();
    if (timestamp <= lastDetectTime) {
      timestamp = lastDetectTime + 1;
    }
    lastDetectTime = timestamp;

    let brightness = null;
    if (timestamp - lastBrightnessTime >= BRIGHTNESS_INTERVAL_MS) {
      brightness = sampleBrightness(videoElement);
      lastBrightnessTime = timestamp;
    }

    const landmarks = detectFaceLandmarks(landmarker, videoElement, timestamp);

    if (!landmarks) {
      onFrame({
        x: previousPointer.x,
        y: previousPointer.y,
        yaw: lastYaw,
        pitch: lastPitch,
        ear: null,
        mouth: null,
        confidence: 0,
        brightness,
        timestamp,
      });
      return;
    }

    const pose = computeHeadPose(landmarks);
    const ear = computeEyeAspectRatio(landmarks);
    const mouth = mouthOpenRatio(landmarks);
    const point = mapToScreen(
      pose,
      previousPointer,
      currentSettings,
      window.innerWidth,
      window.innerHeight
    );

    previousPointer.x = point.x;
    previousPointer.y = point.y;
    lastYaw = pose.yaw;
    lastPitch = pose.pitch;

    onFrame({
      x: point.x,
      y: point.y,
      yaw: pose.yaw,
      pitch: pose.pitch,
      ear,
      mouth,
      confidence: 1,
      brightness,
      timestamp,
    });
  }

  // Keeps asking the browser for the next frame until stop() is called.
  function loop() {
    if (stopped) {
      return;
    }
    rafId = requestAnimationFrame(loop);
    if (!landmarker) {
      return;
    }
    try {
      processFrame();
    } catch (error) {
      // Keep the loop alive if one frame fails. The next frame can still track.
      console.error(error);
    }
  }

  // Opens the selected camera, loads the face model, then starts the frame loop.
  async function start() {
    try {
      const { stream, activeDevice, videoDevices } =
        await getCameraStream(preferredCamera);

      if (stopped) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      mediaStream = stream;
      videoElement.srcObject = stream;
      await videoElement.play();

      if (stopped) {
        return;
      }

      if (onCameraReady) {
        onCameraReady({
          activeDevice,
          devices: videoDevices,
          cameraName: activeDevice?.label || "Front camera",
        });
      }

      const created = await loadFaceLandmarker();
      if (stopped) {
        created.close();
        return;
      }

      landmarker = created;
      rafId = requestAnimationFrame(loop);
    } catch (error) {
      stop();
      throw new Error(cameraErrorMessage(error));
    }
  }

  // Switches to a specific camera device ID.
  async function switchCamera(deviceId) {
    if (stopped) return;
    if (mediaStream) {
      mediaStream.getTracks().forEach((track) => track.stop());
      mediaStream = null;
    }
    const newStream = await navigator.mediaDevices.getUserMedia({
      video: { deviceId: { exact: deviceId } },
      audio: false,
    });
    if (stopped) {
      newStream.getTracks().forEach((track) => track.stop());
      return;
    }
    mediaStream = newStream;
    videoElement.srcObject = newStream;
    await videoElement.play();
  }

  // Updates the active pointer mapping settings without restarting the camera.
  function setSettings(nextSettings) {
    if (nextSettings) {
      currentSettings = nextSettings;
    }
  }

  // Stops the frame loop, releases the face model, and turns the camera off.
  function stop() {
    stopped = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (landmarker) {
      landmarker.close();
      landmarker = null;
    }
    if (mediaStream) {
      mediaStream.getTracks().forEach((track) => track.stop());
      mediaStream = null;
    }
    if (videoElement) {
      videoElement.srcObject = null;
    }
  }

  stop.switchCamera = switchCamera;
  stop.setSettings = setSettings;
  // stop.ready rejects when the camera or the face model cannot start.
  stop.ready = start();
  return stop;
}
