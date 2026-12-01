import { useEffect, useRef, useState } from "react";
import Pointer from "./components/Pointer.jsx";
import DebugPanel from "./components/DebugPanel.jsx";
import { DEFAULT_SETTINGS } from "./settings/defaults.js";
import { createPointerStream } from "./tracking/pointerStream.js";

// Puts the camera preview, the red pointer, and the debug numbers on the page.
export default function App() {
  const videoRef = useRef(null);
  const pointerRef = useRef(null);
  const streamRef = useRef(null);
  const lastBrightnessRef = useRef(null);
  const latestPoseRef = useRef({ yaw: 0, pitch: DEFAULT_SETTINGS.centerPitch });
  const settingsRef = useRef(DEFAULT_SETTINGS);
  const [error, setError] = useState("");
  const [cameraName, setCameraName] = useState("Front camera");
  const [cameras, setCameras] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState("");
  const [debug, setDebug] = useState({
    yaw: 0,
    pitch: 0,
    x: 0,
    y: 0,
    confidence: 0,
    brightness: null,
    fps: 0,
    status: "Starting camera...",
  });

  useEffect(() => {
    const video = videoRef.current;
    const frameTimes = [];
    let lastDebugUpdate = 0;

    // Moves the dot on every frame, and refreshes the debug numbers about 5 times a second.
    function onFrame(sample) {
      const pointer = pointerRef.current;
      if (pointer) {
        pointer.style.left = sample.x + "px";
        pointer.style.top = sample.y + "px";
      }

      if (sample.confidence > 0) {
        latestPoseRef.current = { yaw: sample.yaw, pitch: sample.pitch };
      }

      if (sample.brightness !== null && sample.brightness !== undefined) {
        lastBrightnessRef.current = sample.brightness;
      }

      frameTimes.push(sample.timestamp);
      const windowStart = sample.timestamp - 1000;
      while (frameTimes.length > 0 && frameTimes[0] < windowStart) {
        frameTimes.shift();
      }

      if (sample.timestamp - lastDebugUpdate < 200) {
        return;
      }
      lastDebugUpdate = sample.timestamp;

      setDebug({
        yaw: sample.yaw,
        pitch: sample.pitch,
        x: sample.x,
        y: sample.y,
        confidence: sample.confidence,
        brightness: lastBrightnessRef.current,
        fps: frameTimes.length,
        status: sample.confidence > 0 ? "Face detected" : "No face detected",
      });
    }

    const stop = createPointerStream(video, onFrame, {
      settings: DEFAULT_SETTINGS,
      onCameraReady: ({ activeDevice, devices, cameraName }) => {
        if (cameraName) setCameraName(cameraName);
        if (activeDevice?.deviceId) setSelectedDeviceId(activeDevice.deviceId);
        if (devices && devices.length > 0) setCameras(devices);
      },
    });
    streamRef.current = stop;

    stop.ready.catch((err) => {
      setError(err.message || "The camera could not be started.");
    });

    return () => {
      stop();
    };
  }, []);

  // Re-centers the pointer so the current head position maps to the center of the screen.
  const handleCenterPointer = () => {
    const nextSettings = {
      ...settingsRef.current,
      centerYaw: latestPoseRef.current.yaw,
      centerPitch: latestPoseRef.current.pitch,
    };
    settingsRef.current = nextSettings;
    if (streamRef.current?.setSettings) {
      streamRef.current.setSettings(nextSettings);
    }
  };

  const handleCameraChange = async (e) => {
    const newDeviceId = e.target.value;
    setSelectedDeviceId(newDeviceId);
    const chosen = cameras.find((c) => c.deviceId === newDeviceId);
    if (chosen) {
      setCameraName(chosen.label || "Camera");
    }
    if (streamRef.current?.switchCamera) {
      try {
        await streamRef.current.switchCamera(newDeviceId);
      } catch (err) {
        setError(err.message || "Could not switch camera.");
      }
    }
  };

  return (
    <main className="app">
      <h1>Sanket</h1>
      <button
        type="button"
        className="center-button"
        onClick={handleCenterPointer}
      >
        Center pointer
      </button>
      <video
        ref={videoRef}
        className="camera-preview"
        autoPlay
        muted
        playsInline
      />
      {error ? <p className="error-banner">{error}</p> : null}
      {!error && debug.status === "No face detected" ? (
        <p className="status-banner">No face detected</p>
      ) : null}
      <Pointer ref={pointerRef} />
      <DebugPanel
        yaw={debug.yaw}
        pitch={debug.pitch}
        x={debug.x}
        y={debug.y}
        confidence={debug.confidence}
        brightness={debug.brightness}
        fps={debug.fps}
        status={debug.status}
        cameraName={cameraName}
        cameras={cameras}
        selectedDeviceId={selectedDeviceId}
        onCameraChange={handleCameraChange}
      />
    </main>
  );
}
