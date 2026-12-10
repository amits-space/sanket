import { useState } from "react";
import { saveConsent } from "../study/studyStore.js";

// Displays the plain-language study consent sheet and requires explicit agreement before continuing.
export default function Consent({ participantId, onConsent, onBack }) {
  const [agreed, setAgreed] = useState(false);

  // Records participant consent with timestamp and advances the study session.
  const handleContinue = () => {
    if (!agreed) {
      return;
    }
    saveConsent(participantId);
    onConsent();
  };

  return (
    <section className="study-screen">
      <div className="panel-card card consent-card">
        <h2>Participant Consent ({participantId})</h2>
        <div className="consent-text">
          <p>
            You are invited to take part in an evaluation of Sanket, a browser
            head-pointing tool.
          </p>
          <p>
            <strong>What is recorded:</strong> Only target click positions,
            movement timings, pointer settings, lighting condition, and your
            usability questionnaire responses. No camera video and no names are
            recorded or uploaded.
          </p>
          <p>
            <strong>Voluntary participation:</strong> Taking part is completely
            voluntary. You may stop at any time without giving a reason.
          </p>
          <p>
            Ethics approval reference: [to be filled in by the researcher]
          </p>
        </div>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
          />
          <span>I agree to take part</span>
        </label>

        <div className="button-row">
          <button
            type="button"
            className="primary-btn"
            disabled={!agreed}
            onClick={handleContinue}
          >
            Continue
          </button>
          <button type="button" className="secondary-btn" onClick={onBack}>
            Back
          </button>
        </div>
      </div>
    </section>
  );
}
