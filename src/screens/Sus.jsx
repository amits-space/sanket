import { useState } from "react";
import { scoreSus, SUS_ITEMS } from "../metrics/sus.js";
import { saveSusScore } from "../study/studyStore.js";

const SCALE_VALUES = [1, 2, 3, 4, 5];

// Collects all 10 SUS ratings (1 to 5), computes the score, and saves it for the session.
export default function Sus({ participantId, device, onComplete, onBack }) {
  const [answers, setAnswers] = useState(() => Array(10).fill(null));
  const [error, setError] = useState("");

  const allAnswered = answers.every((v) => v !== null);

  // Updates one SUS item rating in the 10-element answers list.
  const handleSelect = (index, value) => {
    setAnswers((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  };

  // Scores and saves the completed SUS questionnaire for this participant and device.
  const handleSubmit = () => {
    try {
      const score = scoreSus(answers);
      const entry = {
        participantId,
        device,
        sus: score,
        date: new Date().toISOString().slice(0, 10),
      };
      saveSusScore(entry);
      onComplete(score);
    } catch (err) {
      setError(err?.message || "Please answer all 10 items.");
    }
  };

  return (
    <section className="study-screen">
      <div className="panel-card card sus-card">
        <h2>Usability Questionnaire ({participantId} — {device})</h2>
        <p className="lead-text">
          Rate each statement from 1 (Strongly disagree) to 5 (Strongly agree).
        </p>

        <div className="sus-list">
          {SUS_ITEMS.map((item, idx) => (
            <div key={item} className="sus-item">
              <p className="sus-question">
                {idx + 1}. {item}
              </p>
              <div className="sus-scale">
                <span className="sus-anchor">Strongly disagree</span>
                <div className="sus-buttons">
                  {SCALE_VALUES.map((val) => (
                    <button
                      key={val}
                      type="button"
                      className={
                        answers[idx] === val
                          ? "sus-rating-btn selected"
                          : "sus-rating-btn"
                      }
                      onClick={() => handleSelect(idx, val)}
                    >
                      {val}
                    </button>
                  ))}
                </div>
                <span className="sus-anchor">Strongly agree</span>
              </div>
            </div>
          ))}
        </div>

        {error ? <p className="error-text">{error}</p> : null}

        <div className="button-row">
          <button
            type="button"
            className="primary-btn"
            disabled={!allAnswered}
            onClick={handleSubmit}
          >
            Submit
          </button>
          {onBack ? (
            <button type="button" className="secondary-btn" onClick={onBack}>
              Back
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
