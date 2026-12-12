import { useCallback, useEffect, useRef, useState } from "react";
import DebugPanel from "./components/DebugPanel.jsx";
import DwellRing, { DWELL_RING_OFFSET } from "./components/DwellRing.jsx";
import LightingWarning from "./components/LightingWarning.jsx";
import NavIcon from "./components/NavIcon.jsx";
import Pointer from "./components/Pointer.jsx";
import StatusChip from "./components/StatusChip.jsx";
import Board from "./screens/Board.jsx";
import Calibrate from "./screens/Calibrate.jsx";
import Demo from "./screens/Demo.jsx";
import Results from "./screens/Results.jsx";
import Study from "./screens/Study.jsx";
import { getDefaultSettingsFor } from "./settings/defaults.js";
import {
  dwellGraceMs,
  dwellRadiusPx,
  getDeviceProfile,
  getScaleForDevice,
} from "./settings/deviceProfile.js";
import {
  DWELL_KEY,
  MOUTH_KEY,
  pickCameraId,
  readCameraId,
  readToggle,
  writeCameraId,
  writeToggle,
} from "./settings/homeSettings.js";
import { getDefaultMenuOpen, readMenuOpen, writeMenuOpen } from "./settings/menuState.js";
import { loadSettings } from "./settings/settingsStore.js";
import {
  readSavedTheme,
  resolveInitialTheme,
  toggleThemeValue,
  writeTheme,
} from "./settings/theme.js";
import { getInstallHint } from "./pwa/installHint.js";
import {
  loadParticipantCode,
  normalizeParticipantCode,
  saveParticipantCode,
} from "./study/participant.js";
import { createCenterGestureDetector } from "./tracking/centerGesture.js";
import { createDwellDetector } from "./tracking/dwellDetector.js";
import {
  adjustSettingsForLighting,
  getLightingCondition,
} from "./tracking/lighting.js";
import { createMouthClickDetector } from "./tracking/mouthClick.js";
import { createMouseSource } from "./tracking/mouseSource.js";
import { createPointerStream } from "./tracking/pointerStream.js";

const LIGHTING_MODE_KEY = "sanket.lightingMode";
const GESTURE_ENABLED_KEY = "sanket.gestureEnabled";

// Reads the saved lighting mode ("on" or "off") from localStorage, defaulting to "off".
function loadLightingMode() {
  try {
    const raw = window.localStorage.getItem(LIGHTING_MODE_KEY);
    return raw === "on" ? "on" : "off";
  } catch {
    return "off";
  }
}

// Reads the saved gesture re-centre toggle from localStorage, defaulting to true.
function loadGestureEnabled() {
  try {
    const raw = window.localStorage.getItem(GESTURE_ENABLED_KEY);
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
  const initialProfile = getDeviceProfile(window);
  const device = initialProfile.kind;
  const initialSaved = loadSettings(initialParticipant, device);
  const initialSettings = initialSaved || getDefaultSettingsFor(device);

  const [deviceProfile, setDeviceProfile] = useState(initialProfile);
  const [viewport, setViewport] = useState(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
  }));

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
      radius: dwellRadiusPx(
        initialProfile,
        window.innerWidth,
        window.innerHeight
      ),
      dwellMs: initialSettings.dwellMs,
      rearmDistance: 60,
      graceMs: dwellGraceMs(initialProfile),
    })
  );
  const gestureDetectorRef = useRef(createCenterGestureDetector());
  const gestureTimerRef = useRef(null);
  const mouthDetectorRef = useRef(createMouthClickDetector());

  const [screen, setScreen] = useState("home");
  const screenRef = useRef("home");
  const calibrateReturnScreenRef = useRef("tracker");
  const inTappingBlockRef = useRef(false);
  const [mouseMode, setMouseMode] = useState(false);
  const mouseModeRef = useRef(false);
  const [hideHeadPointer, setHideHeadPointer] = useState(false);
  const [dwellEnabled, setDwellEnabled] = useState(() =>
    readToggle(DWELL_KEY, true)
  );
  const dwellEnabledRef = useRef(dwellEnabled);
  const [dwellUi, setDwellUi] = useState({
    progress: 0,
    x: 0,
    y: 0,
    distance: null,
    maxDrift: null,
  });
  const [dwellMs, setDwellMs] = useState(initialSettings.dwellMs);
  const [gestureEnabled, setGestureEnabled] = useState(loadGestureEnabled);
  const gestureEnabledRef = useRef(gestureEnabled);
  const [mouthClickEnabled, setMouthClickEnabled] = useState(() =>
    readToggle(MOUTH_KEY, false)
  );
  const mouthClickEnabledRef = useRef(mouthClickEnabled);
  const [mouthOpen, setMouthOpen] = useState(false);
  const [gestureStep, setGestureStep] = useState(0);
  const [gestureMessage, setGestureMessage] = useState("");
  const [lightingMode, setLightingMode] = useState(loadLightingMode);
  const lightingModeRef = useRef(lightingMode);
  const [lightingCondition, setLightingCondition] = useState(null);
  const lightingConditionRef = useRef(null);
  const installPromptRef = useRef(null);
  const [hasInstallPrompt, setHasInstallPrompt] = useState(false);
  const [isStandalone, setIsStandalone] = useState(
    () =>
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean(window.navigator.standalone)
  );
  const isIos = /iphone|ipad|ipod/i.test(window.navigator.userAgent);

  const [participantInput, setParticipantInput] = useState(initialParticipant);
  const [participantId, setParticipantId] = useState(initialParticipant);
  const [isPersonalized, setIsPersonalized] = useState(Boolean(initialSaved));
  const [detailsOpen, setDetailsOpen] = useState(() =>
    readMenuOpen(window.localStorage, device) ?? getDefaultMenuOpen(device)
  );
  const [theme, setTheme] = useState(() =>
    resolveInitialTheme({ storage: window.localStorage, win: window })
  );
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
    document.documentElement.setAttribute("data-theme", theme);
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute(
        "content",
        theme === "light" ? "#ffffff" : "#000000"
      );
    }
  }, [theme]);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") {
      return undefined;
    }
    const media = window.matchMedia("(prefers-color-scheme: light)");
    // Follows system colour scheme changes when the user has not saved a theme choice.
    const handleSystemThemeChange = (event) => {
      if (readSavedTheme(window.localStorage) !== null) {
        return;
      }
      setTheme(event.matches ? "light" : "dark");
    };
    media.addEventListener("change", handleSystemThemeChange);
    return () => media.removeEventListener("change", handleSystemThemeChange);
  }, []);

  useEffect(() => {
    // Applies device body class and CSS scale variables and updates profile on resize.
    function syncProfile() {
      const next = getDeviceProfile(window);
      const nextWidth = window.innerWidth;
      const nextHeight = window.innerHeight;
      setDeviceProfile(next);
      setViewport({ width: nextWidth, height: nextHeight });
      dwellDetectorRef.current.setConfig({
        radius: dwellRadiusPx(next, nextWidth, nextHeight),
        graceMs: dwellGraceMs(next),
      });
      document.body.classList.remove("phone", "laptop");
      document.body.classList.add(next.kind);
      const { uiScale, pointerScale } = getScaleForDevice(next.kind);
      document.documentElement.style.setProperty("--ui-scale", String(uiScale));
      document.documentElement.style.setProperty(
        "--pointer-scale",
        String(pointerScale)
      );
    }

    syncProfile();
    window.addEventListener("resize", syncProfile);
    return () => {
      window.removeEventListener("resize", syncProfile);
      document.body.classList.remove("phone", "laptop");
    };
  }, []);

  useEffect(() => {
    screenRef.current = screen;
    dwellDetectorRef.current.reset();
    gestureDetectorRef.current.reset();
    mouthDetectorRef.current.reset();
    setMouthOpen(false);
    setGestureStep(0);
    setDwellUi((prev) =>
      prev.progress === 0
        ? prev
        : { ...prev, progress: 0, distance: null, maxDrift: null }
    );
  }, [screen]);

  useEffect(() => {
    mouseModeRef.current = mouseMode;
    if (mouseMode) {
      dwellDetectorRef.current.reset();
      gestureDetectorRef.current.reset();
      mouthDetectorRef.current.reset();
      setMouthOpen(false);
      setGestureStep(0);
      setDwellUi((prev) =>
        prev.progress === 0
          ? prev
          : { ...prev, progress: 0, distance: null, maxDrift: null }
      );
    }
  }, [mouseMode]);

  useEffect(() => {
    if (!mouseMode) {
      return undefined;
    }
    const stopMouse = createMouseSource(window, (sample) => {
      const pointer = pointerRef.current;
      if (pointer) {
        pointer.style.left = sample.x + "px";
        pointer.style.top = sample.y + "px";
      }
    });
    return () => {
      stopMouse();
    };
  }, [mouseMode]);

  useEffect(() => {
    // Toggles simulated mouse mode on pressing M outside text inputs and tapping blocks.
    function handleKeyDown(event) {
      const tag = event.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      if (event.key !== "m" && event.key !== "M") {
        return;
      }
      if (inTappingBlockRef.current) {
        return;
      }
      setMouseMode((prev) => !prev);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    dwellEnabledRef.current = dwellEnabled;
    if (!dwellEnabled) {
      dwellDetectorRef.current.reset();
      setDwellUi((prev) => (prev.progress === 0 ? prev : { ...prev, progress: 0 }));
    }
  }, [dwellEnabled]);

  useEffect(() => {
    gestureEnabledRef.current = gestureEnabled;
    if (!gestureEnabled) {
      gestureDetectorRef.current.reset();
      setGestureStep(0);
    }
  }, [gestureEnabled]);

  useEffect(() => {
    mouthClickEnabledRef.current = mouthClickEnabled;
    if (!mouthClickEnabled) {
      mouthDetectorRef.current.reset();
      setMouthOpen(false);
    }
  }, [mouthClickEnabled]);

  useEffect(() => {
    // Listens for the browser install prompt and standalone installation events.
    function handleBeforeInstallPrompt(event) {
      event.preventDefault();
      installPromptRef.current = event;
      setHasInstallPrompt(true);
    }

    // Hides the install button once Sanket has been installed.
    function handleAppInstalled() {
      installPromptRef.current = null;
      setHasInstallPrompt(false);
      setIsStandalone(true);
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  // Registers or clears the active screen's per-frame sample listener.
  const registerSampleListener = useCallback((fn) => {
    sampleListenerRef.current = fn;
  }, []);

  // Pushes base settings adjusted for the active lighting mode and condition to the stream.
  const pushEffectiveSettings = useCallback(() => {
    if (!streamRef.current?.setSettings) {
      return;
    }
    const effective = adjustSettingsForLighting(
      settingsRef.current,
      lightingConditionRef.current,
      lightingModeRef.current
    );
    streamRef.current.setSettings(effective);
  }, []);

  // Loads saved settings for the active participant and applies them to the pointer stream and dwell detector.
  const applyParticipantSettings = useCallback(
    (code) => {
      const saved = loadSettings(code, device);
      const next = saved || getDefaultSettingsFor(device);
      settingsRef.current = next;
      setIsPersonalized(Boolean(saved));
      setDwellMs(next.dwellMs);
      dwellDetectorRef.current.setDwellMs(next.dwellMs);
      pushEffectiveSettings();
    },
    [device, pushEffectiveSettings]
  );

  useEffect(() => {
    const video = videoRef.current;
    const frameTimes = [];
    let lastDebugUpdate = 0;
    let lastDwellUpdate = 0;
    let lastReportedProgress = 0;
    let lastGestureStep = 0;
    let lastMouthOpen = false;

    // Moves the dot on every frame, updates dwell state, notifies listeners, and refreshes debug numbers.
    function onFrame(sample) {
      const pointer = pointerRef.current;
      if (pointer && !mouseModeRef.current) {
        pointer.style.left = sample.x + "px";
        pointer.style.top = sample.y + "px";
      }

      const ring = ringRef.current;
      if (ring && !mouseModeRef.current) {
        ring.style.left = sample.x + DWELL_RING_OFFSET.x + "px";
        ring.style.top = sample.y + DWELL_RING_OFFSET.y + "px";
      }

      if (sampleListenerRef.current) {
        sampleListenerRef.current(sample);
      }

      let dwellFilling = false;
      let mouthClickedThisFrame = false;

      const isGlobalPointerScreen =
        screenRef.current === "home" ||
        screenRef.current === "tracker" ||
        screenRef.current === "board";

      if (
        isGlobalPointerScreen &&
        mouthClickEnabledRef.current &&
        !mouseModeRef.current
      ) {
        const mouthResult = mouthDetectorRef.current.update(
          sample,
          sample.timestamp
        );
        if (mouthResult.open !== lastMouthOpen) {
          lastMouthOpen = mouthResult.open;
          setMouthOpen(mouthResult.open);
        }
        if (mouthResult.clicked) {
          mouthClickedThisFrame = true;
          triggerDwellClick(mouthResult.x, mouthResult.y);
          dwellDetectorRef.current.markClickAt({
            x: mouthResult.x,
            y: mouthResult.y,
          });
          lastDwellUpdate = sample.timestamp;
          lastReportedProgress = 0;
          setDwellUi({
            progress: 0,
            x: sample.x,
            y: sample.y,
            distance: null,
            maxDrift: null,
          });
        }
      }

      if (
        isGlobalPointerScreen &&
        dwellEnabledRef.current &&
        !mouseModeRef.current &&
        !mouthClickedThisFrame
      ) {
        if (sample.confidence > 0) {
          const dwellResult = dwellDetectorRef.current.update(
            { x: sample.x, y: sample.y },
            sample.timestamp
          );
          dwellFilling = dwellResult.progress > 0 && !dwellResult.clicked;
          if (dwellResult.clicked) {
            triggerDwellClick(dwellResult.x, dwellResult.y);
            mouthDetectorRef.current.reset();
            if (lastMouthOpen) {
              lastMouthOpen = false;
              setMouthOpen(false);
            }
            lastDwellUpdate = sample.timestamp;
            lastReportedProgress = 0;
            setDwellUi({
              progress: 0,
              x: sample.x,
              y: sample.y,
              distance: null,
              maxDrift: null,
            });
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
              distance: dwellDetectorRef.current.getAnchorDistance({
                x: sample.x,
                y: sample.y,
              }),
              maxDrift: dwellDetectorRef.current.getMaxDrift(),
            });
          }
        } else {
          dwellDetectorRef.current.reset();
          if (lastReportedProgress > 0) {
            lastReportedProgress = 0;
            setDwellUi({
              progress: 0,
              x: sample.x,
              y: sample.y,
              distance: null,
              maxDrift: null,
            });
          }
        }
      }

      if (
        screenRef.current === "tracker" &&
        gestureEnabledRef.current &&
        !mouseModeRef.current
      ) {
        if (dwellFilling) {
          gestureDetectorRef.current.reset();
          if (lastGestureStep !== 0) {
            lastGestureStep = 0;
            setGestureStep(0);
          }
        } else {
          const gestureResult = gestureDetectorRef.current.update(
            sample,
            sample.timestamp
          );
          if (gestureResult.recognised) {
            settingsRef.current = {
              ...settingsRef.current,
              centerYaw: sample.yaw,
              centerPitch: sample.pitch,
            };
            if (streamRef.current?.setSettings) {
              streamRef.current.setSettings(
                adjustSettingsForLighting(
                  settingsRef.current,
                  lightingConditionRef.current,
                  lightingModeRef.current
                )
              );
            }
            lastGestureStep = 0;
            setGestureStep(0);
            setGestureMessage("Pointer re-centred");
            if (gestureTimerRef.current) {
              clearTimeout(gestureTimerRef.current);
            }
            gestureTimerRef.current = setTimeout(() => {
              setGestureMessage("");
            }, 2000);
          } else if (gestureResult.step !== lastGestureStep) {
            lastGestureStep = gestureResult.step;
            setGestureStep(gestureResult.step);
          }
        }
      }

      if (sample.confidence > 0) {
        latestPoseRef.current = { yaw: sample.yaw, pitch: sample.pitch };
      }

      if (sample.brightness !== null && sample.brightness !== undefined) {
        lastBrightnessRef.current = sample.brightness;
        const nextCondition = getLightingCondition(sample.brightness);
        if (nextCondition !== lightingConditionRef.current) {
          lightingConditionRef.current = nextCondition;
          setLightingCondition(nextCondition);
          if (streamRef.current?.setSettings) {
            streamRef.current.setSettings(
              adjustSettingsForLighting(
                settingsRef.current,
                nextCondition,
                lightingModeRef.current
              )
            );
          }
        }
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
      onCameraReady: async ({ activeDevice, devices, cameraName }) => {
        const videoDevices = devices || [];
        if (videoDevices.length > 0) {
          setCameras(videoDevices);
        }
        const activeId = activeDevice?.deviceId || "";
        const savedId = readCameraId();
        const chosenId = pickCameraId(savedId, videoDevices);

        if (chosenId && chosenId !== activeId && streamRef.current?.switchCamera) {
          try {
            await streamRef.current.switchCamera(chosenId);
            const chosen = videoDevices.find((c) => c.deviceId === chosenId);
            setSelectedDeviceId(chosenId);
            setCameraName(chosen?.label || "Front camera");
            return;
          } catch (err) {
            setError(err?.message || "Could not switch camera.");
          }
        }

        if (cameraName) setCameraName(cameraName);
        if (activeId) setSelectedDeviceId(activeId);
      },
    });
    streamRef.current = stop;

    stop.ready.catch((err) => {
      setError(err.message || "The camera could not be started.");
    });

    return () => {
      if (gestureTimerRef.current) {
        clearTimeout(gestureTimerRef.current);
      }
      stop();
    };
  }, []);

  // Prompts the user to install Sanket as a PWA and clears the saved prompt event.
  const handleInstallClick = async () => {
    const promptEvent = installPromptRef.current;
    if (!promptEvent) {
      return;
    }
    await promptEvent.prompt();
    if (promptEvent.userChoice) {
      await promptEvent.userChoice;
    }
    installPromptRef.current = null;
    setHasInstallPrompt(false);
  };

  // Toggles dwell selection on or off and saves the choice in localStorage.
  const handleToggleDwell = () => {
    setDwellEnabled((prev) => {
      const next = !prev;
      writeToggle(DWELL_KEY, next);
      return next;
    });
  };

  // Toggles the head gesture re-centre detector on or off and saves the choice in localStorage.
  const handleToggleGesture = () => {
    setGestureEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(GESTURE_ENABLED_KEY, String(next));
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
  };

  // Toggles the optional mouth-open click detector on or off and saves the choice in localStorage.
  const handleToggleMouthClick = () => {
    setMouthClickEnabled((prev) => {
      const next = !prev;
      writeToggle(MOUTH_KEY, next);
      return next;
    });
  };

  // Toggles the expandable Details menu and saves the user's preference.
  const handleToggleDetails = () => {
    setDetailsOpen((prev) => {
      const next = !prev;
      writeMenuOpen(next, window.localStorage);
      return next;
    });
  };

  // Toggles between dark and light themes and persists the choice in localStorage.
  const handleToggleTheme = () => {
    setTheme((prev) => {
      const next = toggleThemeValue(prev);
      writeTheme(next, window.localStorage);
      return next;
    });
  };

  // Toggles lighting-aware smoothing on or off and saves the choice in localStorage.
  const handleToggleLightingMode = () => {
    setLightingMode((prev) => {
      const next = prev === "on" ? "off" : "on";
      lightingModeRef.current = next;
      try {
        window.localStorage.setItem(LIGHTING_MODE_KEY, next);
      } catch {
        // Ignore storage errors.
      }
      pushEffectiveSettings();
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
    pushEffectiveSettings();
  };

  // Switches the active camera device when the user picks one on the home page.
  const handleCameraChange = async (e) => {
    const newDeviceId = e.target.value;
    const prevDeviceId = selectedDeviceId;
    const prevCameraName = cameraName;
    setSelectedDeviceId(newDeviceId);
    const chosen = cameras.find((c) => c.deviceId === newDeviceId);
    if (chosen) {
      setCameraName(chosen.label || "Camera");
    }
    if (streamRef.current?.switchCamera) {
      try {
        await streamRef.current.switchCamera(newDeviceId);
        writeCameraId(newDeviceId);
      } catch (err) {
        setSelectedDeviceId(prevDeviceId);
        setCameraName(prevCameraName);
        setError(err.message || "Could not switch camera.");
      }
    } else {
      writeCameraId(newDeviceId);
    }
  };

  // Applies raw settings directly to the active pointer stream (used by Study blocks).
  const applyRawSettings = useCallback((nextSettings) => {
    if (!nextSettings) {
      return;
    }
    settingsRef.current = nextSettings;
    setDwellMs(nextSettings.dwellMs);
    dwellDetectorRef.current.setDwellMs(nextSettings.dwellMs);
    if (streamRef.current?.setSettings) {
      streamRef.current.setSettings(nextSettings);
    }
  }, []);

  // Applies newly calibrated settings to the stream and returns to the caller screen.
  const handleCalibrationSaved = (settings) => {
    settingsRef.current = settings;
    setIsPersonalized(true);
    setDwellMs(settings.dwellMs);
    dwellDetectorRef.current.setDwellMs(settings.dwellMs);
    pushEffectiveSettings();
    setScreen(calibrateReturnScreenRef.current || "tracker");
  };

  const installHint = getInstallHint({
    isStandalone,
    isIos,
    hasPrompt: hasInstallPrompt,
  });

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

      {mouseMode ? (
        <p className="simulated-badge" role="status">
          Simulated input (mouse)
        </p>
      ) : null}

      {error && !mouseMode ? (
        <div className="error-banner" role="alert">
          <p>{error}</p>
          <button
            type="button"
            className="primary-btn"
            onClick={() => setMouseMode(true)}
          >
            Use mouse instead
          </button>
        </div>
      ) : null}
      {!error &&
      !mouseMode &&
      screen !== "tracker" &&
      screen !== "study" &&
      debug.status === "No face detected" ? (
        <p className="status-banner">No face detected</p>
      ) : null}

      {!hideHeadPointer ? <Pointer ref={pointerRef} /> : null}
      <DwellRing
        ref={ringRef}
        progress={dwellUi.progress}
        x={dwellUi.x}
        y={dwellUi.y}
        visible={
          (screen === "home" || screen === "tracker" || screen === "board") &&
          dwellEnabled &&
          !mouseMode &&
          debug.status === "Face detected"
        }
      />

      {screen === "home" ? (
        <section className="home-screen">
          <div className="home-top-bar">
            <button
              type="button"
              className="btn-secondary theme-toggle"
              aria-pressed={theme === "light"}
              aria-label={
                theme === "light"
                  ? "Theme: Light. Switch to Dark theme"
                  : "Theme: Dark. Switch to Light theme"
              }
              onClick={handleToggleTheme}
            >
              <svg
                className="btn-icon"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                {theme === "light" ? (
                  <>
                    <circle cx="12" cy="12" r="4" />
                    <line x1="12" y1="2" x2="12" y2="5" />
                    <line x1="12" y1="19" x2="12" y2="22" />
                    <line x1="4.93" y1="4.93" x2="7.05" y2="7.05" />
                    <line x1="16.95" y1="16.95" x2="19.07" y2="19.07" />
                    <line x1="2" y1="12" x2="5" y2="12" />
                    <line x1="19" y1="12" x2="22" y2="12" />
                    <line x1="4.93" y1="19.07" x2="7.05" y2="16.95" />
                    <line x1="16.95" y1="7.05" x2="19.07" y2="4.93" />
                  </>
                ) : (
                  <path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z" />
                )}
              </svg>
              <span>{theme === "light" ? "Light" : "Dark"}</span>
            </button>
          </div>
          <header className="home-header">
            <h1 className="home-title">Sanket</h1>
            <p className="lead-text">
              Hands-free pointing for phone and laptop ({device})
            </p>
          </header>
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
              className="btn-primary large-btn home-nav-btn"
              onClick={() => setScreen("demo")}
            >
              <NavIcon name="demo" />
              <span>Quick demo</span>
            </button>
            <button
              type="button"
              className="btn-secondary large-btn home-nav-btn"
              onClick={() => setScreen("board")}
            >
              <NavIcon name="board" />
              <span>Communication board</span>
            </button>
            <button
              type="button"
              className="btn-secondary large-btn home-nav-btn"
              onClick={() => {
                calibrateReturnScreenRef.current = "tracker";
                setScreen("calibrate");
              }}
            >
              <NavIcon name="calibrate" />
              <span>Calibrate</span>
            </button>
            <button
              type="button"
              className="btn-secondary large-btn home-nav-btn"
              onClick={() => setScreen("study")}
            >
              <NavIcon name="study" />
              <span>Study mode</span>
            </button>
          </div>
          <div className="home-secondary-buttons">
            <button
              type="button"
              className="btn-secondary home-nav-btn"
              onClick={() => {
                applyParticipantSettings(participantId);
                setScreen("tracker");
              }}
            >
              <NavIcon name="tracker" />
              <span>Tracker</span>
            </button>
            <button
              type="button"
              className="btn-secondary home-nav-btn"
              onClick={() => setScreen("results")}
            >
              <NavIcon name="results" />
              <span>Results</span>
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setMouseMode((prev) => !prev)}
            >
              {mouseMode ? "Use head camera" : "Use mouse instead"}
            </button>
          </div>
          <div className="settings-card card">
            <h2>Settings</h2>
            <div className="settings-field">
              <label htmlFor="home-camera-select">Camera</label>
              <select
                id="home-camera-select"
                className="settings-select"
                value={cameras.length > 0 ? selectedDeviceId : ""}
                disabled={cameras.length === 0}
                onChange={handleCameraChange}
              >
                {cameras.length === 0 ? (
                  <option value="">Starting camera...</option>
                ) : (
                  cameras.map((cam, idx) => (
                    <option key={cam.deviceId || idx} value={cam.deviceId}>
                      {cam.label || `Camera ${idx + 1}`}
                    </option>
                  ))
                )}
              </select>
            </div>
            <div className="settings-switches">
              <button
                type="button"
                className="btn-secondary settings-switch switch-btn"
                aria-pressed={dwellEnabled}
                onClick={handleToggleDwell}
              >
                <span className="switch-label">Dwell click:</span>
                <span className="switch-control">
                  <span
                    className={dwellEnabled ? "switch-track on" : "switch-track"}
                    aria-hidden="true"
                  >
                    <span className="switch-knob" />
                  </span>
                  <span className="switch-state">
                    {dwellEnabled ? "on" : "off"}
                  </span>
                </span>
              </button>
              <button
                type="button"
                className="btn-secondary settings-switch switch-btn"
                aria-pressed={mouthClickEnabled}
                disabled={mouseMode}
                onClick={handleToggleMouthClick}
              >
                <span className="switch-label">Mouth click:</span>
                <span className="switch-control">
                  <span
                    className={
                      mouthClickEnabled ? "switch-track on" : "switch-track"
                    }
                    aria-hidden="true"
                  >
                    <span className="switch-knob" />
                  </span>
                  <span className="switch-state">
                    {mouthClickEnabled ? "on" : "off"}
                  </span>
                </span>
              </button>
            </div>
          </div>
          {installHint === "prompt" ? (
            <button
              type="button"
              className="secondary-btn install-btn"
              onClick={handleInstallClick}
            >
              Install Sanket
            </button>
          ) : null}
          {installHint === "ios" ? (
            <p className="install-note">
              To install: tap Share, then Add to Home Screen.
            </p>
          ) : null}
        </section>
      ) : null}

      {screen === "tracker" ? (
        <section
          className={
            deviceProfile.isNarrow
              ? "tracker-screen narrow"
              : "tracker-screen"
          }
        >
          <div className="tracker-top">
            <div className="tracker-header">
              <h1>Sanket</h1>
              <StatusChip label={debug.status} />
            </div>
            <p className="settings-summary">
              {isPersonalized
                ? `Personalized (${participantId})`
                : "Default settings"}
            </p>
            <div className="tracker-controls">
              <button
                type="button"
                className="btn-secondary"
                onClick={handleCenterPointer}
              >
                Center pointer
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={handleToggleLightingMode}
              >
                Lighting mode: {lightingMode}
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={handleToggleGesture}
              >
                Gesture re-centre: {gestureEnabled ? "on" : "off"}
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setScreen("home")}
              >
                Back
              </button>
            </div>
            {gestureMessage ? (
              <p className="gesture-banner" role="status">
                {gestureMessage}
              </p>
            ) : null}
            <LightingWarning
              condition={lightingCondition}
              lightingMode={lightingMode}
            />
          </div>
          <DebugPanel
            open={detailsOpen}
            onToggle={handleToggleDetails}
            yaw={debug.yaw}
            pitch={debug.pitch}
            x={debug.x}
            y={debug.y}
            confidence={debug.confidence}
            brightness={debug.brightness}
            lightingCondition={lightingCondition}
            dwellMs={dwellMs}
            fps={debug.fps}
            status={debug.status}
            gestureStep={gestureStep}
            cameraName={cameraName}
            showDwellDiagnostics={dwellEnabled && !mouseMode}
            dwellDistance={dwellUi.distance}
            dwellProgress={dwellUi.progress}
            dwellMaxDrift={dwellUi.maxDrift}
            viewportWidth={viewport.width}
            viewportHeight={viewport.height}
            deviceKind={deviceProfile.kind}
            mouthClickEnabled={mouthClickEnabled && !mouseMode}
            mouthOpen={mouthOpen}
          />
        </section>
      ) : null}

      {screen === "demo" ? (
        <Demo
          device={device}
          deviceProfile={deviceProfile}
          savedCalibration={loadSettings(participantId, device)}
          mouseMode={mouseMode}
          cameraAvailable={!error}
          lightingConditionRef={lightingConditionRef}
          registerSampleListener={registerSampleListener}
          applySettings={applyRawSettings}
          onEnableMouseMode={() => setMouseMode(true)}
          onBack={() => {
            applyParticipantSettings(participantId);
            setScreen("home");
          }}
        />
      ) : null}

      {screen === "board" ? (
        <Board
          mouseMode={mouseMode}
          onEnableMouseMode={() => setMouseMode(true)}
          onBack={() => setScreen("home")}
        />
      ) : null}

      {screen === "calibrate" ? (
        <Calibrate
          participantId={participantId}
          device={device}
          registerSampleListener={registerSampleListener}
          onSaved={handleCalibrationSaved}
          onBack={() =>
            setScreen(
              calibrateReturnScreenRef.current === "study" ? "study" : "home"
            )
          }
        />
      ) : null}

      {screen === "study" ? (
        <Study
          participantId={participantId}
          deviceProfile={deviceProfile}
          lightingConditionRef={lightingConditionRef}
          mouthClickEnabled={mouthClickEnabled}
          mouseMode={mouseMode}
          registerSampleListener={registerSampleListener}
          applySettings={applyRawSettings}
          onSetHidePointer={setHideHeadPointer}
          onTappingActiveChange={(active) => {
            inTappingBlockRef.current = active;
          }}
          onParticipantCodeChange={(code) => {
            setParticipantInput(code);
            setParticipantId(code);
            applyParticipantSettings(code);
          }}
          onOpenCalibrate={(code) => {
            setParticipantInput(code);
            setParticipantId(code);
            calibrateReturnScreenRef.current = "study";
            setScreen("calibrate");
          }}
          onOpenResults={() => setScreen("results")}
          onBack={() => {
            setHideHeadPointer(false);
            applyParticipantSettings(participantId);
            setScreen("home");
          }}
        />
      ) : null}

      {screen === "results" ? (
        <Results
          initialParticipantId={participantId}
          onBack={() => setScreen("home")}
        />
      ) : null}
    </main>
  );
}
