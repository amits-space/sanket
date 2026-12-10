import { useEffect, useRef, useState } from "react";

const BOARD_TILES = ["Yes", "No", "Water", "Help", "Thank you", "Stop"];

// Speaks a selected word with Web Speech API (preferring en-IN if available), ignoring errors.
function speakWord(word) {
  if (
    typeof window === "undefined" ||
    !window.speechSynthesis ||
    typeof window.SpeechSynthesisUtterance !== "function"
  ) {
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new window.SpeechSynthesisUtterance(word);
    const voices =
      typeof window.speechSynthesis.getVoices === "function"
        ? window.speechSynthesis.getVoices()
        : [];
    const indianVoice = voices.find(
      (v) => v.lang && v.lang.toLowerCase().startsWith("en-in")
    );
    if (indianVoice) {
      utterance.lang = "en-IN";
      utterance.voice = indianVoice;
    }
    window.speechSynthesis.speak(utterance);
  } catch {
    // Fall back silently to displaying the word on screen.
  }
}

// Displays a 6-tile communication board selectable by head dwell, mouse click, or tap.
export default function Board({
  mouseMode,
  onEnableMouseMode,
  onBack,
}) {
  const [lastWord, setLastWord] = useState("");
  const [highlighted, setHighlighted] = useState(false);
  const timerRef = useRef(null);

  // Clears any pending highlight timeout on unmount.
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  // Records the chosen tile word, highlights it for 2 seconds, and speaks it aloud.
  const handleSelectTile = (word) => {
    setLastWord(word);
    setHighlighted(true);
    speakWord(word);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      setHighlighted(false);
    }, 2000);
  };

  // Clears the spoken-word banner at the top of the board.
  const handleClear = () => {
    setLastWord("");
    setHighlighted(false);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
  };

  return (
    <section className="board-screen">
      <div className="board-header">
        <div
          className={
            highlighted ? "board-spoken active" : "board-spoken"
          }
          aria-live="polite"
        >
          {lastWord || "Select a tile"}
        </div>
        <div className="board-actions">
          <button
            type="button"
            data-dwell="true"
            className="btn-danger"
            onClick={handleClear}
          >
            Clear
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
          <button
            type="button"
            data-dwell="true"
            className="btn-secondary"
            onClick={onBack}
          >
            Back
          </button>
        </div>
      </div>

      <div className="board-grid">
        {BOARD_TILES.map((word) => (
          <button
            key={word}
            type="button"
            data-dwell="true"
            className="board-tile card"
            onClick={() => handleSelectTile(word)}
          >
            {word}
          </button>
        ))}
      </div>
    </section>
  );
}
