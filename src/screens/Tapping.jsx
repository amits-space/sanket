import { useCallback, useEffect, useRef, useState } from "react";
import DwellRing, { DWELL_RING_OFFSET } from "../components/DwellRing.jsx";
import Target from "../components/Target.jsx";
import {
  buildTargets,
  evaluateSelection,
  movementAxis,
} from "../metrics/targets.js";
import { getDefaultSettingsFor } from "../settings/defaults.js";
import { createDwellDetector } from "../tracking/dwellDetector.js";
import { adjustSettingsForLighting } from "../tracking/lighting.js";

const TOTAL_TRIALS = 18;
const TARGETS_PER_ROUND = 9;

// Runs one 18-trial ISO 9241-9 tapping block for head dwell or mouse/touch clicks.
export default function Tapping({
  participantId,
  device,
  block,
  savedCalibration,
  lightingConditionRef,
  registerSampleListener,
  applySettings,
  onSetHidePointer,
  onBlockComplete,
  onCalibrateNeeded,
  onAbort,
}) {
  const [stage, setStage] = useState("ready");
  const [trialIndex, setTrialIndex] = useState(0);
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

  const needsCalibration =
    block.condition === "personalized" && !savedCalibration;
  const baseSettings =
    block.condition === "personalized" && savedCalibration
      ? savedCalibration
      : getDefaultSettingsFor(device);

  // Updates viewport dimensions if the screen rotates or resizes.
  useEffect(() => {
    function handleResize() {
      setViewport({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    }
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Restores pointer visibility and clears listeners when leaving the tapping screen.
  useEffect(() => {
    return () => {
      const { registerSampleListener, onSetHidePointer } = latestRef.current;
      registerSampleListener(null);
      if (onSetHidePointer) {
        onSetHidePointer(false);
      }
    };
  }, []);

  // Records one selection (hit or miss), advances to the next target, or finishes the block.
  const recordSelection = useCallback(
    (clickX, clickY, timestamp) => {
      const idx = trialIndexRef.current;
      if (idx >= TOTAL_TRIALS) {
        return;
      }

      const layout = buildTargets(
        block.difficulty,
        window.innerWidth,
        window.innerHeight
      );
      const targetIndex = idx % TARGETS_PER_ROUND;
      const target = layout.targets[targetIndex];
      const fromPoint =
        idx === 0
          ? { x: window.innerWidth / 2, y: window.innerHeight / 2 }
          : layout.targets[(idx - 1) % TARGETS_PER_ROUND];
      const axis = movementAxis(fromPoint, target);
      const evaluation = evaluateSelection(
        { x: clickX, y: clickY },
        target,
        axis
      );

      const currentCondition = lightingConditionRef.current ?? null;
      const effectiveSettings = adjustSettingsForLighting(
        baseSettings,
        currentCondition,
        block.lightingMode
      );

      const record = {
        participantId,
        device,
        condition: block.condition,
        lightingMode: block.lightingMode,
        lightingCondition: currentCondition,
        block: block.blockNumber,
        difficulty: block.difficulty,
        D: layout.D,
        W: layout.W,
        trialIndex: idx,
        targetIndex,
        startTime: trialStartRef.current,
        endTime: timestamp,
        MT: timestamp - trialStartRef.current,
        hit: evaluation.hit,
        endpointX: clickX,
        endpointY: clickY,
        endpointDeviation: evaluation.endpointDeviation,
        endpointOffset: evaluation.endpointOffset,
        pointerMethod: block.pointerMethod,
        dwellMs: block.pointerMethod === "head" ? baseSettings.dwellMs : null,
        settingsSnapshot: {
          alpha: effectiveSettings.alpha,
          deadZone: effectiveSettings.deadZone,
          rangeYaw: effectiveSettings.rangeYaw,
          rangePitch: effectiveSettings.rangePitch,
          dwellMs: effectiveSettings.dwellMs,
        },
      };

      trialsRef.current.push(record);
      const nextIndex = idx + 1;

      if (nextIndex >= TOTAL_TRIALS) {
        registerSampleListener(null);
        if (onSetHidePointer) {
          onSetHidePointer(false);
        }
        onBlockComplete(trialsRef.current);
        return;
      }

      trialIndexRef.current = nextIndex;
      trialStartRef.current = timestamp;
      setTrialIndex(nextIndex);
    },
    [
      baseSettings,
      block,
      device,
      lightingConditionRef,
      onBlockComplete,
      onSetHidePointer,
      participantId,
      registerSampleListener,
    ]
  );

  latestRef.current = {
    baseSettings,
    applySettings,
    recordSelection,
    registerSampleListener,
    onSetHidePointer,
    lightingConditionRef,
  };

  // Connects head-pointer dwell selection and dynamic lighting adjustment while a head block runs.
  useEffect(() => {
    const {
      baseSettings,
      applySettings,
      recordSelection,
      registerSampleListener,
      onSetHidePointer,
      lightingConditionRef,
    } = latestRef.current;

    if (stage !== "running") {
      return undefined;
    }

    if (onSetHidePointer) {
      onSetHidePointer(block.pointerMethod !== "head");
    }

    if (block.pointerMethod !== "head") {
      registerSampleListener(null);
      return undefined;
    }

    const detector = createDwellDetector({
      radius: 40,
      dwellMs: baseSettings.dwellMs,
      rearmDistance: 60,
    });
    dwellDetectorRef.current = detector;

    let lastDwellUi = 0;
    let lastProgress = 0;
    let lastAppliedCondition = lightingConditionRef.current;

    applySettings(
      adjustSettingsForLighting(
        baseSettings,
        lastAppliedCondition,
        block.lightingMode
      )
    );

    registerSampleListener((sample) => {
      if (sample.brightness !== null && sample.brightness !== undefined) {
        const currentCondition = lightingConditionRef.current;
        if (currentCondition !== lastAppliedCondition) {
          lastAppliedCondition = currentCondition;
          applySettings(
            adjustSettingsForLighting(
              baseSettings,
              currentCondition,
              block.lightingMode
            )
          );
        }
      }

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
  }, [stage, block.lightingMode, block.pointerMethod]);

  // Starts the 18-trial tapping block and records the initial start time.
  const handleStartBlock = () => {
    if (needsCalibration) {
      return;
    }
    trialsRef.current = [];
    trialIndexRef.current = 0;
    trialStartRef.current = performance.now();
    setTrialIndex(0);
    setDwellUi({ progress: 0, x: 0, y: 0 });
    setStage("running");
  };

  // Handles mouse or touch selection on the tapping surface.
  const handleSurfaceClick = (event) => {
    if (stage !== "running" || block.pointerMethod === "head") {
      return;
    }
    recordSelection(event.clientX, event.clientY, performance.now());
  };

  if (stage === "ready") {
    return (
      <section className="study-screen">
        <div className="panel-card">
          <h2>Block {block.blockNumber}</h2>
          <ul className="results-list">
            <li>Condition: {block.condition}</li>
            <li>Difficulty: {block.difficulty}</li>
            <li>Pointer: {block.pointerMethod}</li>
            <li>Lighting: {block.lightingNote}</li>
          </ul>
          {needsCalibration ? (
            <>
              <p className="error-text">
                Personal calibration is required before running this block.
              </p>
              <div className="button-row">
                <button
                  type="button"
                  className="primary-btn"
                  onClick={onCalibrateNeeded}
                >
                  Calibrate first
                </button>
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={onAbort}
                >
                  Back
                </button>
              </div>
            </>
          ) : (
            <div className="button-row">
              <button
                type="button"
                className="primary-btn"
                onClick={handleStartBlock}
              >
                Start
              </button>
              <button
                type="button"
                className="secondary-btn"
                onClick={onAbort}
              >
                Back
              </button>
            </div>
          )}
        </div>
      </section>
    );
  }

  const layout = buildTargets(
    block.difficulty,
    viewport.width,
    viewport.height
  );
  const currentTargetIndex = trialIndex % TARGETS_PER_ROUND;
  const currentRound = Math.floor(trialIndex / TARGETS_PER_ROUND) + 1;

  return (
    <section
      className={
        block.pointerMethod === "head"
          ? "tapping-surface"
          : "tapping-surface direct-pointer"
      }
      onClick={handleSurfaceClick}
    >
      <div
        className="tapping-hud"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="tapping-progress">
          Target {currentTargetIndex + 1} of {TARGETS_PER_ROUND}, round{" "}
          {currentRound} of 2
        </p>
        <button
          type="button"
          className="secondary-btn"
          onClick={onAbort}
        >
          Leave block
        </button>
      </div>

      {layout.targets.map((target) => (
        <Target
          key={target.index}
          x={target.x}
          y={target.y}
          radius={target.radius}
          active={target.index === currentTargetIndex}
        />
      ))}

      {block.pointerMethod === "head" ? (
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
