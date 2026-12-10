import { useEffect, useRef, useState } from "react";
import { computeCalibration } from "../settings/calibrate.js";
import { saveSettings } from "../settings/settingsStore.js";
import {
  collectStepA,
  collectStepB,
  DOT_DURATION_MS,
  dotPositions,
  HOLD_DURATION_MS,
} from "../tracking/calibrationRunner.js";

// Runs the 9-dot movement and 3-second hold-still calibration workflow.
export default function Calibrate({
  participantId,
  device,
  registerSampleListener,
  onSaved,
  onBack,
}) {
  const [stage, setStage] = useState("instructions");
  const [dotIndex, setDotIndex] = useState(0);
  const [dotCoords, setDotCoords] = useState({ x: 0, y: 0 });
  const [holdSeconds, setHoldSeconds] = useState(3);
  const [result, setResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");

  const samplesRef = useRef([]);
  const dotStartsRef = useRef([]);
  const holdStartRef = useRef(0);

  // Registers the sample listener while calibrating and clears it on unmount.
  useEffect(() => {
    registerSampleListener((sample) => {
      samplesRef.current.push(sample);
    });
    return () => {
      registerSampleListener(null);
    };
  }, [registerSampleListener]);

  // Advances through the 9 dots, then the 3-second hold-still countdown, then computes settings.
  useEffect(() => {
    if (stage !== "dots" && stage !== "hold") {
      return undefined;
    }

    const timers = [];

    if (stage === "dots") {
      const points = dotPositions(window.innerWidth, window.innerHeight);
      samplesRef.current = [];
      dotStartsRef.current = [];

      points.forEach((point, idx) => {
        const timer = setTimeout(() => {
          dotStartsRef.current.push(performance.now());
          setDotIndex(idx);
          setDotCoords(point);
        }, idx * DOT_DURATION_MS);
        timers.push(timer);
      });

      const toHoldTimer = setTimeout(() => {
        setHoldSeconds(3);
        setStage("hold");
      }, points.length * DOT_DURATION_MS);
      timers.push(toHoldTimer);
    }

    if (stage === "hold") {
      holdStartRef.current = performance.now();
      setHoldSeconds(3);

      timers.push(setTimeout(() => setHoldSeconds(2), 1000));
      timers.push(setTimeout(() => setHoldSeconds(1), 2000));

      const finishTimer = setTimeout(() => {
        try {
          const stepA = collectStepA(samplesRef.current, dotStartsRef.current);
          const stepB = collectStepB(samplesRef.current, holdStartRef.current);
          const calibrated = computeCalibration(stepA, stepB);
          setResult(calibrated);
          setErrorMessage("");
          setStage("results");
        } catch (err) {
          setErrorMessage(
            err?.message || "Calibration failed. Please try again."
          );
          setStage("error");
        }
      }, HOLD_DURATION_MS);
      timers.push(finishTimer);
    }

    return () => {
      timers.forEach((id) => clearTimeout(id));
    };
  }, [stage]);

  // Starts a fresh calibration run from the instructions screen.
  const handleStart = () => {
    setResult(null);
    setErrorMessage("");
    setDotIndex(0);
    setStage("dots");
  };

  // Resets back to instructions so the user can repeat calibration.
  const handleRedo = () => {
    setResult(null);
    setErrorMessage("");
    setStage("instructions");
  };

  // Saves the calibrated settings and applies them to the active pointer stream.
  const handleSave = () => {
    if (!result) {
      return;
    }
    const {
      centerYaw,
      centerPitch,
      rangeYaw,
      rangePitch,
      alpha,
      deadZone,
      dwellMs,
    } = result;
    const settingsToSave = {
      centerYaw,
      centerPitch,
      rangeYaw,
      rangePitch,
      alpha,
      deadZone,
      dwellMs,
    };
    saveSettings(participantId, device, settingsToSave);
    onSaved(settingsToSave);
    registerSampleListener(null);
  };

  return (
    <section className="calibrate-screen">
      {stage === "instructions" ? (
        <div className="panel-card card">
          <h2>Personalize Sanket ({participantId})</h2>
          <p className="lead-text">
            Follow the red dot with your head. Move only as far as is comfortable.
          </p>
          <div className="button-row">
            <button type="button" className="primary-btn" onClick={handleStart}>
              Start
            </button>
            <button type="button" className="secondary-btn" onClick={onBack}>
              Back
            </button>
          </div>
        </div>
      ) : null}

      {stage === "dots" ? (
        <div className="calibration-stage">
          <div className="tapping-hud">
            <p className="calibration-label-inline">Dot {dotIndex + 1} of 9</p>
            <button type="button" className="secondary-btn" onClick={onBack}>
              Back
            </button>
          </div>
          <div
            className="calibration-dot"
            style={{ left: dotCoords.x + "px", top: dotCoords.y + "px" }}
          />
        </div>
      ) : null}

      {stage === "hold" ? (
        <div className="panel-card card">
          <h2>Hold your head still</h2>
          <p className="countdown-number">{holdSeconds}</p>
          <div className="button-row hold-actions">
            <button type="button" className="secondary-btn" onClick={onBack}>
              Back
            </button>
          </div>
        </div>
      ) : null}

      {stage === "results" && result ? (
        <div className="panel-card card">
          <h2>Calibration results ({participantId})</h2>
          <ul className="results-list">
            <li>
              Center: yaw {result.centerYaw.toFixed(3)}, pitch{" "}
              {result.centerPitch.toFixed(3)}
            </li>
            <li>
              Range: yaw {result.rangeYaw.toFixed(3)}, pitch{" "}
              {result.rangePitch.toFixed(3)}
            </li>
            <li>Jitter: {result.jitter.toFixed(4)}</li>
            <li>Smoothing (alpha): {result.alpha.toFixed(2)}</li>
            <li>Dead zone: {result.deadZone.toFixed(1)} px</li>
            <li>Dwell time: {Math.round(result.dwellMs)} ms</li>
          </ul>
          <div className="button-row">
            <button type="button" className="primary-btn" onClick={handleSave}>
              Save and use
            </button>
            <button type="button" className="secondary-btn" onClick={handleRedo}>
              Redo
            </button>
            <button type="button" className="secondary-btn" onClick={onBack}>
              Back
            </button>
          </div>
        </div>
      ) : null}

      {stage === "error" ? (
        <div className="panel-card card">
          <h2>Calibration could not finish</h2>
          <p className="error-text">{errorMessage}</p>
          <div className="button-row">
            <button type="button" className="primary-btn" onClick={handleRedo}>
              Try again
            </button>
            <button type="button" className="secondary-btn" onClick={onBack}>
              Back
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
