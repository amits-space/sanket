import { useState } from "react";
import { summarizeBlocks } from "../metrics/fitts.js";
import { clearSettings } from "../settings/settingsStore.js";
import {
  blocksToCsv,
  downloadCsv,
  susToCsv,
  trialsToCsv,
} from "../study/csvExport.js";
import {
  clearConsentFor,
  clearStudyStateFor,
  clearSusFor,
  loadSusScores,
} from "../study/studyStore.js";
import { clearTrialsFor, loadTrials } from "../study/trialLogger.js";

// Formats a nullable metric number with fixed decimals or "n/a".
function formatMetric(value, decimals) {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "n/a";
  }
  return value.toFixed(decimals);
}

// Displays summarized ISO 9241-9 block metrics, SUS scores, CSV exports, and participant clearing.
export default function Results({ initialParticipantId, onBack }) {
  const [selectedParticipant, setSelectedParticipant] = useState(
    initialParticipantId || "ALL"
  );
  const [trials, setTrials] = useState(() => loadTrials());
  const [susRows, setSusRows] = useState(() => loadSusScores());
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearCalibration, setClearCalibration] = useState(false);

  const participantCodes = Array.from(
    new Set([
      ...trials.map((t) => t.participantId).filter(Boolean),
      ...susRows.map((s) => s.participantId).filter(Boolean),
    ])
  ).sort();

  const activeFilter =
    selectedParticipant === "ALL" || participantCodes.includes(selectedParticipant)
      ? selectedParticipant
      : "ALL";

  const filteredTrials =
    activeFilter === "ALL"
      ? trials
      : trials.filter((t) => t.participantId === activeFilter);
  const filteredSus =
    activeFilter === "ALL"
      ? susRows
      : susRows.filter((s) => s.participantId === activeFilter);
  const blockRows = summarizeBlocks(filteredTrials);

  // Downloads all filtered trials as a CSV file.
  const handleDownloadTrials = () => {
    const suffix = activeFilter === "ALL" ? "all" : activeFilter;
    downloadCsv(`sanket-trials-${suffix}.csv`, trialsToCsv(filteredTrials));
  };

  // Downloads all filtered block summaries as a CSV file.
  const handleDownloadBlocks = () => {
    const suffix = activeFilter === "ALL" ? "all" : activeFilter;
    downloadCsv(`sanket-blocks-${suffix}.csv`, blocksToCsv(blockRows));
  };

  // Downloads all filtered SUS session scores as a CSV file.
  const handleDownloadSus = () => {
    const suffix = activeFilter === "ALL" ? "all" : activeFilter;
    downloadCsv(`sanket-sus-${suffix}.csv`, susToCsv(filteredSus));
  };

  // Deletes trials, study state, consent, and SUS scores (and optionally calibration) for one participant.
  const handleConfirmClear = () => {
    if (activeFilter === "ALL") {
      return;
    }
    clearTrialsFor(activeFilter);
    clearStudyStateFor(activeFilter);
    clearConsentFor(activeFilter);
    clearSusFor(activeFilter);
    if (clearCalibration) {
      clearSettings(activeFilter, "laptop");
      clearSettings(activeFilter, "phone");
    }
    setTrials(loadTrials());
    setSusRows(loadSusScores());
    setSelectedParticipant("ALL");
    setConfirmClear(false);
    setClearCalibration(false);
  };

  return (
    <section className="results-screen">
      <div className="results-container">
        <div className="results-header">
          <h2>Study Results</h2>
          <div className="results-filter">
            <label htmlFor="results-participant">Participant</label>
            <select
              id="results-participant"
              value={activeFilter}
              onChange={(e) => {
                setSelectedParticipant(e.target.value);
                setConfirmClear(false);
              }}
            >
              <option value="ALL">All participants</option>
              {participantCodes.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="summary-stats-grid card">
          <div className="summary-stat">
            <span className="summary-stat-value">{blockRows.length}</span>
            <span className="summary-stat-label">Study blocks</span>
          </div>
          <div className="summary-stat">
            <span className="summary-stat-value">{filteredTrials.length}</span>
            <span className="summary-stat-label">Logged trials</span>
          </div>
          <div className="summary-stat">
            <span className="summary-stat-value">{filteredSus.length}</span>
            <span className="summary-stat-label">SUS responses</span>
          </div>
        </div>

        {blockRows.length === 0 ? (
          <p className="lead-text">No study blocks recorded yet.</p>
        ) : (
          <div className="table-scroll">
            <table className="results-table">
              <thead>
                <tr>
                  <th>Participant</th>
                  <th>Device</th>
                  <th>Condition</th>
                  <th>Pointer</th>
                  <th>Lighting mode</th>
                  <th>Lighting</th>
                  <th>Difficulty</th>
                  <th>n</th>
                  <th>Misses</th>
                  <th>Error %</th>
                  <th>Mean MT (ms)</th>
                  <th>Mean We (px)</th>
                  <th>Mean IDe (bits)</th>
                  <th>TP (bits/s)</th>
                </tr>
              </thead>
              <tbody>
                {blockRows.map((row) => (
                  <tr
                    key={`${row.participantId}-${row.device}-${row.block}-${row.condition}-${row.lightingMode}`}
                  >
                    <td>{row.participantId}</td>
                    <td>{row.device}</td>
                    <td>{row.condition}</td>
                    <td>{row.pointerMethod}</td>
                    <td>{row.lightingMode}</td>
                    <td>{row.lightingCondition || "n/a"}</td>
                    <td>{row.difficulty}</td>
                    <td>{row.n}</td>
                    <td>{row.misses}</td>
                    <td>{(row.errorRate * 100).toFixed(1)}%</td>
                    <td>{Math.round(row.meanMT)}</td>
                    <td>{formatMetric(row.meanWe, 1)}</td>
                    <td>{formatMetric(row.meanIDe, 2)}</td>
                    <td>{formatMetric(row.TP, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="sus-summary card">
          <h3>SUS Scores</h3>
          {filteredSus.length === 0 ? (
            <p>No SUS scores recorded yet.</p>
          ) : (
            <ul className="results-list">
              {filteredSus.map((row) => (
                <li key={`${row.participantId}-${row.device}`}>
                  {row.participantId} ({row.device}): SUS {row.sus.toFixed(1)}{" "}
                  on {row.date}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="button-row results-actions">
          <button
            type="button"
            className="btn-primary"
            disabled={filteredTrials.length === 0}
            onClick={handleDownloadTrials}
          >
            Download trials CSV
          </button>
          <button
            type="button"
            className="btn-secondary"
            disabled={blockRows.length === 0}
            onClick={handleDownloadBlocks}
          >
            Download blocks CSV
          </button>
          <button
            type="button"
            className="btn-secondary"
            disabled={filteredSus.length === 0}
            onClick={handleDownloadSus}
          >
            Download SUS CSV
          </button>
          {activeFilter !== "ALL" ? (
            <button
              type="button"
              className="btn-danger"
              onClick={() => setConfirmClear((prev) => !prev)}
            >
              Clear this participant&apos;s data
            </button>
          ) : null}
          <button type="button" className="btn-secondary" onClick={onBack}>
            Back
          </button>
        </div>

        {confirmClear && activeFilter !== "ALL" ? (
          <div className="panel-card card confirm-clear-box">
            <p>
              Delete trials, study progress, consent, and SUS scores for{" "}
              <strong>{activeFilter}</strong>?
            </p>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={clearCalibration}
                onChange={(e) => setClearCalibration(e.target.checked)}
              />
              <span>Also delete saved calibration settings for {activeFilter}</span>
            </label>
            <div className="button-row">
              <button
                type="button"
                className="btn-danger"
                onClick={handleConfirmClear}
              >
                Confirm clear
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setConfirmClear(false);
                  setClearCalibration(false);
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
