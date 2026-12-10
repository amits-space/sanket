import { useCallback, useEffect, useRef, useState } from "react";
import DetailsMenu from "../components/DetailsMenu.jsx";
import DwellRing, { DWELL_RING_OFFSET } from "../components/DwellRing.jsx";
import StatusChip from "../components/StatusChip.jsx";
import Target from "../components/Target.jsx";
import {
  buildTargets,
  evaluateSelection,
  movementAxis,
} from "../metrics/targets.js";
import { getDefaultSettingsFor } from "../settings/defaults.js";
import { dwellGraceMs, dwellRadiusPx } from "../settings/deviceProfile.js";
import { createDwellDetector } from "../tracking/dwellDetector.js";
import { adjustSettingsForLighting } from "../tracking/lighting.js";
import {
  createMouthClickDetector,
  SELECTION_DEDUP_MS,
  shouldAcceptSelection,
} from "../tracking/mouthClick.js";

const TOTAL_TRIALS = 18;
const TARGETS_PER_ROUND = 9;

// Runs one 18-trial ISO 9241-9 tapping block for head dwell or mouse/touch clicks.
export default function Tapping({
  participantId,
  device,
  deviceProfile,
  block,
  savedCalibration,
  lightingConditionRef,
  mouthClickEnabled = false,
  mouseMode = false,
  registerSampleListener,
  applySettings,
  onSetHidePointer,
  onTappingActiveChange,
  onBlockComplete,
  onCalibrateNeeded,
  onAbort,
}) {
  const [stage, setStage] = useState("ready");
  const [trialIndex, setTrialIndex] = useState(0);
  const [dwellUi, setDwellUi] = useState({ progress: 0, x: 0, y: 0 });
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [diag, setDiag] = useState({
    yaw: 0,
    pitch: 0,
    x: 0,
    y: 0,
    confidence: 0,
    brightness: null,
    fps: 0,
    status: "Starting...",
    anchorDistance: null,
    maxDrift: null,
    mouthOpen: false,
  });
  const [faceDetected, setFaceDetected] = useState(true);
  const [viewport, setViewport] = useState(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
  }));

  const activeProfile = deviceProfile || { kind: device };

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

  // Updates viewport dimensions and dwell detector radius if the screen rotates or resizes.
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

  // Restores pointer visibility and clears listeners when leaving the tapping screen.
  useEffect(() => {
    return () => {
      const {
        registerSampleListener,
        onSetHidePointer,
        onTappingActiveChange,
      } = latestRef.current;
      registerSampleListener(null);
      if (onSetHidePointer) {
        onSetHidePointer(false);
      }
      if (onTappingActiveChange) {
        onTappingActiveChange(false);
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
    onTappingActiveChange,
    lightingConditionRef,
    mouthClickEnabled,
    mouseMode,
  };

  // Connects head-pointer dwell selection and dynamic lighting adjustment while a head block runs.
  useEffect(() => {
    const {
      baseSettings,
      applySettings,
      recordSelection,
      registerSampleListener,
      onSetHidePointer,
      onTappingActiveChange,
      lightingConditionRef,
    } = latestRef.current;

    if (onTappingActiveChange) {
      onTappingActiveChange(stage === "running");
    }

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
    const mouthDetector = createMouthClickDetector();

    let lastDwellUi = 0;
    let lastProgress = 0;
    let lastDiagUpdate = 0;
    let lastBrightness = null;
    let lastSelectionTime = null;
    const frameTimes = [];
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
        lastBrightness = sample.brightness;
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

      frameTimes.push(sample.timestamp);
      const windowStart = sample.timestamp - 1000;
      while (frameTimes.length > 0 && frameTimes[0] < windowStart) {
        frameTimes.shift();
      }

      const ring = ringRef.current;
      if (ring) {
        ring.style.left = sample.x + DWELL_RING_OFFSET.x + "px";
        ring.style.top = sample.y + DWELL_RING_OFFSET.y + "px";
      }

      if (sample.confidence <= 0) {
        detector.reset();
        mouthDetector.reset();
        setFaceDetected(false);
        if (lastProgress > 0) {
          lastProgress = 0;
          setDwellUi({ progress: 0, x: sample.x, y: sample.y });
        }
        if (sample.timestamp - lastDiagUpdate >= 200) {
          lastDiagUpdate = sample.timestamp;
          setDiag({
            yaw: sample.yaw,
            pitch: sample.pitch,
            x: sample.x,
            y: sample.y,
            confidence: sample.confidence,
            brightness: lastBrightness,
            fps: frameTimes.length,
            status: "No face detected",
            anchorDistance: null,
            maxDrift: null,
            mouthOpen: false,
          });
        }
        return;
      }

      setFaceDetected(true);
      const useMouth =
        Boolean(latestRef.current.mouthClickEnabled) &&
        !latestRef.current.mouseMode;
      const mouthResult = useMouth
        ? mouthDetector.update(sample, sample.timestamp)
        : { clicked: false, open: false, openMs: 0 };

      const dwellResult = detector.update(
        { x: sample.x, y: sample.y },
        sample.timestamp
      );
      const anchorDistance = detector.getAnchorDistance({
        x: sample.x,
        y: sample.y,
      });
      const maxDrift = detector.getMaxDrift();

      if (sample.timestamp - lastDiagUpdate >= 200) {
        lastDiagUpdate = sample.timestamp;
        setDiag({
          yaw: sample.yaw,
          pitch: sample.pitch,
          x: sample.x,
          y: sample.y,
          confidence: sample.confidence,
          brightness: lastBrightness,
          fps: frameTimes.length,
          status: "Face detected",
          anchorDistance,
          maxDrift,
          mouthOpen: mouthResult.open,
        });
      }

      if (
        mouthResult.clicked &&
        shouldAcceptSelection(
          lastSelectionTime,
          sample.timestamp,
          SELECTION_DEDUP_MS
        )
      ) {
        lastSelectionTime = sample.timestamp;
        detector.markClickAt({ x: mouthResult.x, y: mouthResult.y });
        lastDwellUi = sample.timestamp;
        lastProgress = 0;
        setDwellUi({ progress: 0, x: sample.x, y: sample.y });
        recordSelection(mouthResult.x, mouthResult.y, sample.timestamp);
        return;
      }

      if (dwellResult.clicked) {
        if (
          shouldAcceptSelection(
            lastSelectionTime,
            sample.timestamp,
            SELECTION_DEDUP_MS
          )
        ) {
          lastSelectionTime = sample.timestamp;
          mouthDetector.reset();
          lastDwellUi = sample.timestamp;
          lastProgress = 0;
          setDwellUi({ progress: 0, x: sample.x, y: sample.y });
          recordSelection(dwellResult.x, dwellResult.y, sample.timestamp);
        }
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
        <div className="panel-card card">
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
        <div className="tapping-progress-wrap">
          <div className="progress-bar-track" aria-hidden="true">
            <div
              className="progress-bar-fill"
              style={{
                width: `${Math.round(((trialIndex + 1) / TOTAL_TRIALS) * 100)}%`,
              }}
            />
          </div>
          <div className="tapping-progress-meta">
            <p className="tapping-progress">
              Target {currentTargetIndex + 1} of {TARGETS_PER_ROUND}, round{" "}
              {currentRound} of 2
            </p>
            {block.pointerMethod === "head" ? (
              <StatusChip label={diag.status} />
            ) : null}
          </div>
        </div>
        <button
          type="button"
          className="btn-secondary"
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
        <>
          <DwellRing
            ref={ringRef}
            progress={dwellUi.progress}
            x={dwellUi.x}
            y={dwellUi.y}
            visible={faceDetected}
          />
          <div
            className="tapping-details-wrap"
            onClick={(event) => event.stopPropagation()}
          >
            <DetailsMenu
              open={detailsOpen}
              onToggle={() => setDetailsOpen((prev) => !prev)}
              yaw={diag.yaw}
              pitch={diag.pitch}
              x={diag.x}
              y={diag.y}
              confidence={diag.confidence}
              brightness={diag.brightness}
              lightingCondition={lightingConditionRef.current}
              dwellMs={baseSettings.dwellMs}
              fps={diag.fps}
              status={diag.status}
              showDwellDiagnostics
              dwellDistance={diag.anchorDistance}
              dwellProgress={dwellUi.progress}
              dwellMaxDrift={diag.maxDrift}
              viewportWidth={viewport.width}
              viewportHeight={viewport.height}
              deviceKind={activeProfile.kind}
              mouthClickEnabled={mouthClickEnabled && !mouseMode}
              mouthOpen={diag.mouthOpen}
            />
          </div>
        </>
      ) : null}
    </section>
  );
}
