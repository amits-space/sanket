import { useCallback, useEffect, useRef, useState } from "react";
import DwellRing, { DWELL_RING_OFFSET } from "../components/DwellRing.jsx";
import Target from "../components/Target.jsx";
import { buildDemoSummary } from "../demo/demoSummary.js";
import {
  buildTargets,
  evaluateSelection,
  movementAxis,
} from "../metrics/targets.js";
import { getDefaultSettingsFor } from "../settings/defaults.js";
import { dwellGraceMs, dwellRadiusPx } from "../settings/deviceProfile.js";
import { createDwellDetector } from "../tracking/dwellDetector.js";
import { adjustSettingsForLighting } from "../tracking/lighting.js";

const DEMO_TARGETS = 9;

// Runs a one-round, 9-target medium-difficulty demo without writing any study data.
export default function Demo({
  device,
  deviceProfile,
  savedCalibration,
  mouseMode,
  cameraAvailable,
  lightingConditionRef,
  registerSampleListener,
  applySettings,
  onEnableMouseMode,
  onBack,
}) {
  const [stage, setStage] = useState("instructions");
  const [trialIndex, setTrialIndex] = useState(0);
  const [summary, setSummary] = useState(null);
  const [dwellUi, setDwellUi] = useState({ progress: 0, x: 0, y: 0 });
  const [faceDetected, setFaceDetected] = useState(true);
  const [viewport, setViewport] = useState(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
  }));

  const ringRef = useRef(null);
  const trialsRef = useRef([]);
  const trialIndexRef = useRef(0);
  const trialStartRef = useRef(0);
  const dwellDetectorRef = useRef(null);
  const latestRef = useRef(null);

  const activeProfile = deviceProfile || { kind: device };
  const baseSettings = savedCalibration || getDefaultSettingsFor(device);
  const useHeadInput = cameraAvailable && !mouseMode;

  // Updates viewport dimensions and dwell radius when the window resizes or rotates.
  useEffect(() => {
    function handleResize() {
      const nextWidth = window.innerWidth;
      const nextHeight = window.innerHeight;
      setViewport({ width: nextWidth, height: nextHeight });
      if (dwellDetectorRef.current?.setConfig) {
        dwellDetectorRef.current.setConfig({
          radius: dwellRadiusPx(activeProfile, nextWidth, nextHeight),
          graceMs: dwellGraceMs(activeProfile),
        });
      }
    }
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [activeProfile]);

  // Clears the sample listener if Demo unmounts mid-run.
  useEffect(() => {
    return () => {
      if (latestRef.current?.registerSampleListener) {
        latestRef.current.registerSampleListener(null);
      }
    };
  }, []);

  // Records one demo selection in memory and finishes after 9 targets.
  const recordSelection = useCallback(
    (clickX, clickY, timestamp) => {
      const idx = trialIndexRef.current;
      if (idx >= DEMO_TARGETS) {
        return;
      }

      const layout = buildTargets(
        "medium",
        window.innerWidth,
        window.innerHeight
      );
      const target = layout.targets[idx];
      const fromPoint =
        idx === 0
          ? { x: window.innerWidth / 2, y: window.innerHeight / 2 }
          : layout.targets[idx - 1];
      const axis = movementAxis(fromPoint, target);
      const evaluation = evaluateSelection(
        { x: clickX, y: clickY },
        target,
        axis
      );

      trialsRef.current.push({
        D: layout.D,
        W: layout.W,
        startTime: trialStartRef.current,
        endTime: timestamp,
        MT: timestamp - trialStartRef.current,
        hit: evaluation.hit,
        endpointDeviation: evaluation.endpointDeviation,
      });

      const nextIndex = idx + 1;
      if (nextIndex >= DEMO_TARGETS) {
        registerSampleListener(null);
        setSummary(buildDemoSummary(trialsRef.current));
        setStage("results");
        return;
      }

      trialIndexRef.current = nextIndex;
      trialStartRef.current = timestamp;
      setTrialIndex(nextIndex);
    },
    [registerSampleListener]
  );

  latestRef.current = {
    baseSettings,
    applySettings,
    recordSelection,
    registerSampleListener,
    lightingConditionRef,
  };

  // Connects head-dwell selection when running the demo with a live camera.
  useEffect(() => {
    const {
      baseSettings,
      applySettings,
      recordSelection,
      registerSampleListener,
      lightingConditionRef,
    } = latestRef.current;

    if (stage !== "running" || !useHeadInput) {
      registerSampleListener(null);
      return undefined;
    }

    const detector = createDwellDetector({
      radius: dwellRadiusPx(
        activeProfile,
        window.innerWidth,
        window.innerHeight
      ),
      dwellMs: baseSettings.dwellMs,
      rearmDistance: 60,
      graceMs: dwellGraceMs(activeProfile),
    });
    dwellDetectorRef.current = detector;

    let lastDwellUi = 0;
    let lastProgress = 0;

    applySettings(
      adjustSettingsForLighting(
        baseSettings,
        lightingConditionRef.current,
        "off"
      )
    );

    registerSampleListener((sample) => {
      const ring = ringRef.current;
      if (ring) {
        ring.style.left = sample.x + DWELL_RING_OFFSET.x + "px";
        ring.style.top = sample.y + DWELL_RING_OFFSET.y + "px";
      }

      if (sample.confidence <= 0) {
        detector.reset();
        setFaceDetected(false);
        if (lastProgress > 0) {
          lastProgress = 0;
          setDwellUi({ progress: 0, x: sample.x, y: sample.y });
        }
        return;
      }

      setFaceDetected(true);
      const dwellResult = detector.update(
        { x: sample.x, y: sample.y },
        sample.timestamp
      );

      if (dwellResult.clicked) {
        lastDwellUi = sample.timestamp;
        lastProgress = 0;
        setDwellUi({ progress: 0, x: sample.x, y: sample.y });
        recordSelection(dwellResult.x, dwellResult.y, sample.timestamp);
      } else if (
        sample.timestamp - lastDwellUi >= 100 ||
        (dwellResult.progress === 0 && lastProgress > 0)
      ) {
        lastDwellUi = sample.timestamp;
        lastProgress = dwellResult.progress;
        setDwellUi({
          progress: dwellResult.progress,
          x: sample.x,
          y: sample.y,
        });
      }
    });

    return () => {
      registerSampleListener(null);
    };
  }, [stage, useHeadInput, activeProfile]);

  // Starts the 9-target demo round.
  const handleStart = () => {
    trialsRef.current = [];
    trialIndexRef.current = 0;
    trialStartRef.current = performance.now();
    setTrialIndex(0);
    setSummary(null);
    setDwellUi({ progress: 0, x: 0, y: 0 });
    setStage("running");
  };

  // Handles mouse or touch selection during the demo when head dwell is not active.
  const handleSurfaceClick = (event) => {
    if (stage !== "running" || useHeadInput) {
      return;
    }
    recordSelection(event.clientX, event.clientY, performance.now());
  };

  if (stage === "instructions") {
    return (
      <section className="study-screen">
        <div className="panel-card card">
          <h2>Quick demo</h2>
          <p className="lead-text">
            Move the pointer to the highlighted target and hold it still. Or use
            mouse or tap.
          </p>
          <div className="button-row">
            <button
              type="button"
              className="btn-primary"
              onClick={handleStart}
            >
              Start
            </button>
            {!mouseMode && onEnableMouseMode ? (
              <button
                type="button"
                className="btn-secondary"
                onClick={onEnableMouseMode}
              >
                Use mouse instead
              </button>
            ) : null}
            <button type="button" className="btn-secondary" onClick={onBack}>
              Back
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (stage === "results" && summary) {
    return (
      <section className="study-screen">
        <div className="panel-card card">
          <h2>Quick demo results</h2>
          <div className="summary-stats-grid">
            <div className="summary-stat">
              <span className="summary-stat-value">
                {summary.hits} of {summary.total}
              </span>
              <span className="summary-stat-label">Hits</span>
            </div>
            <div className="summary-stat">
              <span className="summary-stat-value">
                {summary.errorRatePercent === null
                  ? "n/a"
                  : `${summary.errorRatePercent}%`}
              </span>
              <span className="summary-stat-label">Error rate</span>
            </div>
            <div className="summary-stat">
              <span className="summary-stat-value">
                {summary.meanMtMs === null ? "n/a" : `${summary.meanMtMs} ms`}
              </span>
              <span className="summary-stat-label">Mean movement time</span>
            </div>
          </div>
          <div className="button-row">
            <button
              type="button"
              className="btn-primary"
              onClick={handleStart}
            >
              Run again
            </button>
            <button type="button" className="btn-secondary" onClick={onBack}>
              Back
            </button>
          </div>
        </div>
      </section>
    );
  }

  const layout = buildTargets("medium", viewport.width, viewport.height);

  return (
    <section
      className={
        useHeadInput ? "tapping-surface" : "tapping-surface direct-pointer"
      }
      onClick={handleSurfaceClick}
    >
      <div
        className="tapping-hud"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="tapping-progress">
          Target {trialIndex + 1} of {DEMO_TARGETS}
        </p>
        <button type="button" className="secondary-btn" onClick={onBack}>
          Back
        </button>
      </div>

      {layout.targets.map((target) => (
        <Target
          key={target.index}
          x={target.x}
          y={target.y}
          radius={target.radius}
          active={target.index === trialIndex}
        />
      ))}

      {useHeadInput ? (
        <DwellRing
          ref={ringRef}
          progress={dwellUi.progress}
          x={dwellUi.x}
          y={dwellUi.y}
          visible={faceDetected}
        />
      ) : null}
    </section>
  );
}
