import { detectFaceLandmarks, loadFaceLandmarker } from "./faceTracker.js";
import { computeHeadPose } from "./headPose.js";
import { mapToScreen } from "./pointerMap.js";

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

// Finds a video device matching the target name, avoiding IR cameras when looking for standard camera.
function findCameraDevice(devices, preferredName) {
  if (!devices || devices.length === 0) return null;
  const target = (preferredName || "").trim().toLowerCase();

  // 1. Exact match (case-insensitive)
  const exact = devices.find(
    (d) => d.kind === "videoinput" && d.label.trim().toLowerCase() === target
  );
  if (exact) return exact;

  // 2. Specific matching for "Integrated Camera" to avoid "Integrated IR Camera"
  if (target.includes("integrated camera") || target === "integrated") {
    const nonIr = devices.find((d) => {
      if (d.kind !== "videoinput") return false;
      const label = d.label.toLowerCase();
      return (
        label.includes("integrated") &&
        label.includes("camera") &&
        !label.includes("ir")
      );
    });
    if (nonIr) return nonIr;
  }

  // 3. Substring match
  if (target) {
    const substring = devices.find(
      (d) => d.kind === "videoinput" && d.label.toLowerCase().includes(target)
    );
    if (substring) return substring;
  }

  return devices.find((d) => d.kind === "videoinput") || null;
}

// Enumerates cameras, prompting for permission if needed, and selects the preferred camera.
async function getCameraStream(preferredName = "Integrated Camera") {
  let devices = await navigator.mediaDevices.enumerateDevices();
  let videoDevices = devices.filter((d) => d.kind === "videoinput");

  let initialStream = null;
  // Device labels are hidden until permission is granted at least once
  const hasLabels = videoDevices.some((d) => Boolean(d.label));
  if (!hasLabels) {
    initialStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user" },
      audio: false,
    });
    devices = await navigator.mediaDevices.enumerateDevices();
    videoDevices = devices.filter((d) => d.kind === "videoinput");
  }

  const matched = findCameraDevice(videoDevices, preferredName);

  // If initialStream is already open and happens to be the matched camera
  if (initialStream) {
    const track = initialStream.getVideoTracks()[0];
    const settings = track ? track.getSettings() : null;
    if (matched && settings && settings.deviceId === matched.deviceId) {
      return {
        stream: initialStream,
        activeDevice: matched,
        videoDevices,
      };
    }
    // Otherwise release initial stream tracks to open the target camera
    initialStream.getTracks().forEach((t) => t.stop());
  }

  // If a matched camera device was identified
  if (matched && matched.deviceId) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { deviceId: { exact: matched.deviceId } },
        audio: false,
      });
      return {
        stream,
        activeDevice: matched,
        videoDevices,
      };
    } catch {
      // If exact constraint is rejected, try ideal constraint
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { deviceId: matched.deviceId },
          audio: false,
        });
        return {
          stream,
          activeDevice: matched,
          videoDevices,
        };
      } catch {
        // Fall back to default user camera below
      }
    }
  }

  // Fallback to default user facing camera
  const fallbackStream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: "user" },
    audio: false,
  });
  const track = fallbackStream.getVideoTracks()[0];
  const settings = track ? track.getSettings() : null;
  const activeDevice =
    videoDevices.find((d) => settings && d.deviceId === settings.deviceId) ||
    videoDevices[0] ||
    null;

  return {
    stream: fallbackStream,
    activeDevice,
    videoDevices,
  };
}

// Starts the camera and face loop, calls onFrame for each sample, and returns a stop function.
export function createPointerStream(videoElement, onFrame, options = {}) {
  const preferredCamera =
    typeof options === "string"
      ? options
      : options?.preferredCamera ?? "Integrated Camera";
  const onCameraReady =
    typeof options === "object" ? options?.onCameraReady : null;

  let stopped = false;
  let rafId = 0;
  let lastVideoTime = -1;
  let lastDetectTime = -1;
  let landmarker = null;
  let mediaStream = null;
  let lastYaw = 0;
  let lastPitch = 0;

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

    const landmarks = detectFaceLandmarks(landmarker, videoElement, timestamp);

    if (!landmarks) {
      onFrame({
        x: previousPointer.x,
        y: previousPointer.y,
        yaw: lastYaw,
        pitch: lastPitch,
        confidence: 0,
        timestamp,
      });
      return;
    }

    const pose = computeHeadPose(landmarks);
    const point = mapToScreen(
      pose,
      previousPointer,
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
      confidence: 1,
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
          cameraName: activeDevice?.label || "Integrated Camera",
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
  // stop.ready rejects when the camera or the face model cannot start.
  stop.ready = start();
  return stop;
}
