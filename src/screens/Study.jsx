import { useEffect, useState } from "react";
import { loadSettings } from "../settings/settingsStore.js";
import { normalizeParticipantCode, saveParticipantCode } from "../study/participant.js";
import { buildSessionPlan, getDeviceOrder, participantNumberFrom } from "../study/studyPlan.js";
import {
  hasConsent,
  loadStudyState,
  loadSusScoresFor,
  saveStudyState,
} from "../study/studyStore.js";
import { appendTrials } from "../study/trialLogger.js";
import Consent from "./Consent.jsx";
import Sus from "./Sus.jsx";
import Tapping from "./Tapping.jsx";

// Orchestrates the per-device study session: setup/resume, consent, device check, blocks, and SUS.
export default function Study({
  participantId: initialParticipantId,
  deviceProfile,
  lightingConditionRef,
  mouthClickEnabled = false,
  mouseMode = false,
  registerSampleListener,
  applySettings,
  onSetHidePointer,
  onTappingActiveChange,
  onParticipantCodeChange,
  onOpenCalibrate,
  onOpenResults,
  onBack,
}) {
  const device = deviceProfile.kind;
  const [codeInput, setCodeInput] = useState(initialParticipantId);
  const [activeCode, setActiveCode] = useState(initialParticipantId);
  const [includeDimBlocks, setIncludeDimBlocks] = useState(false);
  const [includeMouseBaseline, setIncludeMouseBaseline] = useState(false);
  const [completedBlocks, setCompletedBlocks] = useState([]);
  const [susDone, setSusDone] = useState(false);
  const [susScore, setSusScore] = useState(null);
  const [stage, setStage] = useState("setup");
  const [orientationConfirmed, setOrientationConfirmed] = useState(false);

  // Loads saved progress and session options whenever the active participant code or device changes.
  useEffect(() => {
    const saved = loadStudyState(activeCode, device);
    const susEntries = loadSusScoresFor(activeCode);
    const deviceSus = susEntries.find((s) => s.device === device);

    if (saved) {
      setIncludeDimBlocks(Boolean(saved.includeDimBlocks));
      setIncludeMouseBaseline(Boolean(saved.includeMouseBaseline));
      setCompletedBlocks(
        Array.isArray(saved.completedBlocks) ? saved.completedBlocks : []
      );
      setSusDone(Boolean(saved.susDone || deviceSus));
    } else {
      setIncludeDimBlocks(false);
      setIncludeMouseBaseline(false);
      setCompletedBlocks([]);
      setSusDone(Boolean(deviceSus));
    }
    setSusScore(deviceSus ? deviceSus.sus : null);
  }, [activeCode, device]);

  const participantNumber = participantNumberFrom(activeCode);
  const plan = buildSessionPlan({
    participantNumber,
    device,
    includeDimBlocks: device === "laptop" && includeDimBlocks,
    includeMouseBaseline: device === "laptop" && includeMouseBaseline,
  });

  const nextBlock = plan.find(
    (block) => !completedBlocks.includes(block.blockNumber)
  );
  const savedCalibration = loadSettings(activeCode, device);

  // Updates the participant code and loads any existing saved session state to resume.
  const handleCodeChange = (event) => {
    const raw = event.target.value;
    setCodeInput(raw);
    const normalized = normalizeParticipantCode(raw);
    setActiveCode(normalized);
    saveParticipantCode(normalized);
    if (onParticipantCodeChange) {
      onParticipantCodeChange(normalized);
    }
  };

  // Persists the current session progress and options to localStorage.
  const persistState = (nextCompleted, nextSusDone, dimOpt, mouseOpt) => {
    saveStudyState({
      participantId: activeCode,
      device,
      completedBlocks: nextCompleted,
      susDone: nextSusDone,
      includeDimBlocks: device === "laptop" && dimOpt,
      includeMouseBaseline: device === "laptop" && mouseOpt,
    });
  };

  // Starts or resumes the study session from consent, device check, next block, or SUS.
  const handleStartSession = () => {
    persistState(
      completedBlocks,
      susDone,
      includeDimBlocks,
      includeMouseBaseline
    );
    setOrientationConfirmed(false);
    if (!hasConsent(activeCode)) {
      setStage("consent");
      return;
    }
    if (!nextBlock) {
      setStage(susDone ? "complete" : "sus");
      return;
    }
    setStage("deviceCheck");
  };

  // Advances from consent to the device orientation check or completion if already done.
  const handleConsentDone = () => {
    if (!nextBlock) {
      setStage(susDone ? "complete" : "sus");
      return;
    }
    setStage("deviceCheck");
  };

  // Saves all 18 trials of a completed block and advances to the next block or SUS.
  const handleBlockComplete = (trials) => {
    appendTrials(trials);
    const blockNum = nextBlock.blockNumber;
    const updatedBlocks = completedBlocks.includes(blockNum)
      ? completedBlocks
      : [...completedBlocks, blockNum];
    setCompletedBlocks(updatedBlocks);
    persistState(
      updatedBlocks,
      susDone,
      includeDimBlocks,
      includeMouseBaseline
    );

    const remaining = plan.find(
      (b) => !updatedBlocks.includes(b.blockNumber)
    );
    if (remaining) {
      setStage("block");
    } else if (!susDone) {
      setStage("sus");
    } else {
      setStage("complete");
    }
  };

  // Marks SUS complete and moves to the session summary screen.
  const handleSusComplete = (score) => {
    setSusScore(score);
    setSusDone(true);
    persistState(
      completedBlocks,
      true,
      includeDimBlocks,
      includeMouseBaseline
    );
    setStage("complete");
  };

  if (stage === "consent") {
    return (
      <Consent
        participantId={activeCode}
        onConsent={handleConsentDone}
        onBack={() => setStage("setup")}
      />
    );
  }

  if (stage === "deviceCheck") {
    const orientationLabel = deviceProfile.isPortrait
      ? "portrait"
      : "landscape";
    return (
      <section className="study-screen">
        <div className="panel-card card">
          <h2>Device Check ({activeCode})</h2>
          <ul className="results-list">
            <li>Detected device: {device}</li>
            <li>Screen orientation: {orientationLabel}</li>
            <li>
              Next block: Block {nextBlock ? nextBlock.blockNumber : "-"} of{" "}
              {plan.length}
            </li>
          </ul>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={orientationConfirmed}
              onChange={(e) => setOrientationConfirmed(e.target.checked)}
            />
            <span>Screen is in the intended orientation</span>
          </label>
          <div className="button-row">
            <button
              type="button"
              className="primary-btn"
              disabled={!orientationConfirmed}
              onClick={() => setStage("block")}
            >
              Continue to block
            </button>
            <button
              type="button"
              className="secondary-btn"
              onClick={() => setStage("setup")}
            >
              Back
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (stage === "block" && nextBlock) {
    return (
      <Tapping
        key={`${activeCode}-${device}-${nextBlock.blockNumber}`}
        participantId={activeCode}
        device={device}
        deviceProfile={deviceProfile}
        block={nextBlock}
        savedCalibration={savedCalibration}
        lightingConditionRef={lightingConditionRef}
        mouthClickEnabled={mouthClickEnabled}
        mouseMode={mouseMode}
        registerSampleListener={registerSampleListener}
        applySettings={applySettings}
        onSetHidePointer={onSetHidePointer}
        onTappingActiveChange={onTappingActiveChange}
        onBlockComplete={handleBlockComplete}
        onCalibrateNeeded={() => onOpenCalibrate(activeCode)}
        onAbort={() => setStage("setup")}
      />
    );
  }

  if (stage === "sus") {
    return (
      <Sus
        participantId={activeCode}
        device={device}
        onComplete={handleSusComplete}
        onBack={() => setStage("setup")}
      />
    );
  }

  if (stage === "complete") {
    return (
      <section className="study-screen">
        <div className="panel-card card">
          <h2>Session complete ({activeCode} — {device})</h2>
          <p className="lead-text">
            All {plan.length} blocks and the SUS questionnaire are saved.
          </p>
          {susScore !== null ? (
            <p className="lead-text">SUS score: {susScore.toFixed(1)}</p>
          ) : null}
          <div className="button-row">
            <button
              type="button"
              className="primary-btn"
              onClick={onOpenResults}
            >
              Results
            </button>
            <button type="button" className="secondary-btn" onClick={onBack}>
              Home
            </button>
          </div>
        </div>
      </section>
    );
  }

  const deviceOrder = getDeviceOrder(participantNumber);
  const doneCount = plan.filter((b) =>
    completedBlocks.includes(b.blockNumber)
  ).length;

  return (
    <section className="study-screen">
      <div className="panel-card card">
        <h2>Study Session</h2>
        <div className="participant-box">
          <label htmlFor="study-participant">Participant code</label>
          <input
            id="study-participant"
            type="text"
            value={codeInput}
            onChange={handleCodeChange}
            placeholder="P01"
          />
        </div>

        <ul className="results-list">
          <li>Current device: {device}</li>
          <li>
            Intended device order: {deviceOrder[0]} then {deviceOrder[1]}
          </li>
          <li>
            Progress on {device}: {doneCount} of {plan.length} blocks
            {susDone ? " (SUS done)" : ""}
          </li>
        </ul>

        {device === "laptop" ? (
          <div className="study-options">
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={includeDimBlocks}
                onChange={(e) => {
                  const val = e.target.checked;
                  setIncludeDimBlocks(val);
                  persistState(
                    completedBlocks,
                    susDone,
                    val,
                    includeMouseBaseline
                  );
                }}
              />
              <span>Include dim-light blocks</span>
            </label>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={includeMouseBaseline}
                onChange={(e) => {
                  const val = e.target.checked;
                  setIncludeMouseBaseline(val);
                  persistState(
                    completedBlocks,
                    susDone,
                    includeDimBlocks,
                    val
                  );
                }}
              />
              <span>Include mouse baseline block</span>
            </label>
          </div>
        ) : null}

        <div className="button-row">
          <button
            type="button"
            className="primary-btn"
            onClick={handleStartSession}
          >
            {doneCount > 0 || susDone ? "Resume session" : "Start session"}
          </button>
          <button type="button" className="secondary-btn" onClick={onBack}>
            Back
          </button>
        </div>
      </div>
    </section>
  );
}
