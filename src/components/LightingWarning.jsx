// Displays a low-light warning banner when lighting is dim, plus a smoothing note when lighting mode is on.
export default function LightingWarning({ condition, lightingMode }) {
  if (condition !== "dim") {
    return null;
  }

  return (
    <div className="lighting-warning" role="status">
      <p>Low light: move to a brighter spot for better tracking.</p>
      {lightingMode === "on" ? (
        <p className="lighting-note">
          Smoothing increased for steadier pointing.
        </p>
      ) : null}
    </div>
  );
}
