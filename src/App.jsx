import { useCallback, useEffect, useRef, useState } from "react";
import DebugPanel from "./components/DebugPanel.jsx";
import DwellRing, { DWELL_RING_OFFSET } from "./components/DwellRing.jsx";
import Pointer from "./components/Pointer.jsx";
import Calibrate from "./screens/Calibrate.jsx";
import { DEFAULT_SETTINGS } from "./settings/defaults.js";
import { detectDevice, loadSettings } from "./settings/settingsStore.js";
import {
  loadParticipantCode,
  normalizeParticipantCode,
  saveParticipantCode,
} from "./study/participant.js";
import { createDwellDetector } from "./tracking/dwellDetector.js";
import { createPointerStream } from "./tracking/pointerStream.js";

const DWELL_ENABLED_KEY = "sanket.dwellEnabled";

// Reads the saved dwell-click toggle from localStorage, defaulting to true.
function loadDwellEnabled() {
  try {
    const raw = window.localStorage.getItem(DWELL_ENABLED_KEY);
    if (raw === null) {
      return true;
    }
    return raw !== "false";
  } catch {
    return true;
  }
}

// Finds the nearest button, role="button", or data-dwell element at a screen coordinate.
function triggerDwellClick(x, y) {
  const element = document.elementFromPoint(x, y);
  if (!element || typeof element.closest !== "function") {
    return;
  }
  const target = element.closest('button, [role="button"], [data-dwell]');
  if (target && typeof target.click === "function") {
    target.click();
  }
}

// Owns the single shared camera stream and switches between Home, Tracker, and Calibrate screens.
export default function App() {
  const initialParticipant = loadParticipantCode();
  const device = detectDevice();
  const initialSaved = loadSettings(initialParticipant, device);
  const initialSettings = initialSaved || DEFAULT_SETTINGS;

  const videoRef = useRef(null);
  const pointerRef = useRef(null);
  const ringRef = useRef(null);
  const streamRef = useRef(null);
  const sampleListenerRef = useRef(null);
  const lastBrightnessRef = useRef(null);
  const latestPoseRef = useRef({
    yaw: 0,
    pitch: initialSettings.centerPitch,
  });
  const settingsRef = useRef(initialSettings);
  const dwellDetectorRef = useRef(
    createDwellDetector({
      radius: 40,
      dwellMs: initialSettings.dwellMs,
      rearmDistance: 60,
    })
  );

  const [screen, setScreen] = useState("home");
  const screenRef = useRef("home");
  const [dwellEnabled, setDwellEnabled] = useState(loadDwellEnabled);
  const dwellEnabledRef = useRef(dwellEnabled);
  const [dwellUi, setDwellUi] = useState({ progress: 0, x: 0, y: 0 });
  const [dwellMs, setDwellMs] = useState(initialSettings.dwellMs);

  const [participantInput, setParticipantInput] = useState(initialParticipant);
  const [participantId, setParticipantId] = useState(initialParticipant);
  const [isPersonalized, setIsPersonalized] = useState(Boolean(initialSaved));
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
    screenRef.current = screen;
    if (screen !== "tracker") {
      dwellDetectorRef.current.reset();
      setDwellUi((prev) => (prev.progress === 0 ? prev : { ...prev, progress: 0 }));
    }
  }, [screen]);

  useEffect(() => {
    dwellEnabledRef.current = dwellEnabled;
    if (!dwellEnabled) {
      dwellDetectorRef.current.reset();
      setDwellUi((prev) => (prev.progress === 0 ? prev : { ...prev, progress: 0 }));
    }
  }, [dwellEnabled]);

  // Registers or clears the active screen's per-frame sample listener.
  const registerSampleListener = useCallback((fn) => {
    sampleListenerRef.current = fn;
  }, []);

  // Loads saved settings for the active participant and applies them to the pointer stream and dwell detector.
  const applyParticipantSettings = useCallback(
    (code) => {
      const saved = loadSettings(code, device);
      const next = saved || DEFAULT_SETTINGS;
      settingsRef.current = next;
      setIsPersonalized(Boolean(saved));
      setDwellMs(next.dwellMs);
      dwellDetectorRef.current.setDwellMs(next.dwellMs);
      if (streamRef.current?.setSettings) {
        streamRef.current.setSettings(next);
      }
    },
    [device]
  );

  useEffect(() => {
    const video = videoRef.current;
    const frameTimes = [];
    let lastDebugUpdate = 0;
    let lastDwellUpdate = 0;
    let lastReportedProgress = 0;

    // Moves the dot on every frame, updates dwell state, notifies listeners, and refreshes debug numbers.
    function onFrame(sample) {
      const pointer = pointerRef.current;
      if (pointer) {
        pointer.style.left = sample.x + "px";
        pointer.style.top = sample.y + "px";
      }

      const ring = ringRef.current;
      if (ring) {
        ring.style.left = sample.x + DWELL_RING_OFFSET.x + "px";
        ring.style.top = sample.y + DWELL_RING_OFFSET.y + "px";
      }

      if (sampleListenerRef.current) {
        sampleListenerRef.current(sample);
      }

      if (screenRef.current === "tracker" && dwellEnabledRef.current) {
        if (sample.confidence > 0) {
          const dwellResult = dwellDetectorRef.current.update(
            { x: sample.x, y: sample.y },
            sample.timestamp
          );
          if (dwellResult.clicked) {
            triggerDwellClick(dwellResult.x, dwellResult.y);
            lastDwellUpdate = sample.timestamp;
            lastReportedProgress = 0;
            setDwellUi({ progress: 0, x: sample.x, y: sample.y });
          } else if (
            sample.timestamp - lastDwellUpdate >= 100 ||
            (dwellResult.progress === 0 && lastReportedProgress > 0)
          ) {
            lastDwellUpdate = sample.timestamp;
            lastReportedProgress = dwellResult.progress;
            setDwellUi({
              progress: dwellResult.progress,
              x: sample.x,
              y: sample.y,
            });
          }
        } else {
          dwellDetectorRef.current.reset();
          if (lastReportedProgress > 0) {
            lastReportedProgress = 0;
            setDwellUi({ progress: 0, x: sample.x, y: sample.y });
          }
        }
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
      settings: settingsRef.current,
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

  // Toggles dwell selection on or off and saves the choice in localStorage.
  const handleToggleDwell = () => {
    setDwellEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(DWELL_ENABLED_KEY, String(next));
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
  };

  // Saves the normalized participant code and updates active settings when the input changes.
  const handleParticipantChange = (e) => {
    const raw = e.target.value;
    setParticipantInput(raw);
    const normalized = normalizeParticipantCode(raw);
    setParticipantId(normalized);
    saveParticipantCode(normalized);
    applyParticipantSettings(normalized);
  };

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

  // Switches the active camera device when the user picks one in the debug panel.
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

  // Applies newly calibrated settings to the stream and opens the tracker screen.
  const handleCalibrationSaved = (settings) => {
    settingsRef.current = settings;
    setIsPersonalized(true);
    setDwellMs(settings.dwellMs);
    dwellDetectorRef.current.setDwellMs(settings.dwellMs);
    if (streamRef.current?.setSettings) {
      streamRef.current.setSettings(settings);
    }
    setScreen("tracker");
  };

  return (
    <main className="app">
      <video
        ref={videoRef}
        className={
          screen === "tracker" ? "camera-preview" : "camera-preview-hidden"
        }
        autoPlay
        muted
        playsInline
      />

      {error ? <p className="error-banner">{error}</p> : null}
      {!error && debug.status === "No face detected" ? (
        <p className="status-banner">No face detected</p>
      ) : null}

      <Pointer ref={pointerRef} />
      <DwellRing
        ref={ringRef}
        progress={dwellUi.progress}
        x={dwellUi.x}
        y={dwellUi.y}
        visible={
          screen === "tracker" &&
          dwellEnabled &&
          debug.status === "Face detected"
        }
      />

      {screen === "home" ? (
        <section className="home-screen">
          <h1>Sanket</h1>
          <p className="lead-text">
            Hands-free head pointer ({device})
          </p>
          <div className="participant-box">
            <label htmlFor="participant-code">Participant code</label>
            <input
              id="participant-code"
              type="text"
              value={participantInput}
              onChange={handleParticipantChange}
              placeholder="P00"
            />
          </div>
          <div className="home-buttons">
            <button
              type="button"
              className="primary-btn large-btn"
              onClick={() => {
                applyParticipantSettings(participantId);
                setScreen("tracker");
              }}
            >
              Tracker
            </button>
            <button
              type="button"
              className="secondary-btn large-btn"
              onClick={() => setScreen("calibrate")}
            >
              Calibrate
            </button>
          </div>
        </section>
      ) : null}

      {screen === "tracker" ? (
        <section className="tracker-screen">
          <div className="top-bar">
            <h1>Sanket</h1>
            <span className="settings-badge">
              {isPersonalized
                ? `Settings: personalized (${participantId})`
                : "Settings: default"}
            </span>
          </div>
          <div className="button-row">
            <button
              type="button"
              className="center-button"
              onClick={handleCenterPointer}
            >
              Center pointer
            </button>
            <button
              type="button"
              className="secondary-btn"
              onClick={handleToggleDwell}
            >
              Dwell click: {dwellEnabled ? "on" : "off"}
            </button>
            <button
              type="button"
              className="secondary-btn"
              onClick={() => setScreen("home")}
            >
              Back
            </button>
          </div>
          <DebugPanel
            yaw={debug.yaw}
            pitch={debug.pitch}
            x={debug.x}
            y={debug.y}
            confidence={debug.confidence}
            brightness={debug.brightness}
            dwellMs={dwellMs}
            fps={debug.fps}
            status={debug.status}
            cameraName={cameraName}
            cameras={cameras}
            selectedDeviceId={selectedDeviceId}
            onCameraChange={handleCameraChange}
          />
        </section>
      ) : null}

      {screen === "calibrate" ? (
        <Calibrate
          participantId={participantId}
          device={device}
          registerSampleListener={registerSampleListener}
          onSaved={handleCalibrationSaved}
          onBack={() => setScreen("home")}
        />
      ) : null}
    </main>
  );
}
