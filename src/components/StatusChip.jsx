// Maps a status string to a visual tone name without changing the displayed label.
function statusTone(label) {
  if (label === "Face detected") {
    return "success";
  }
  if (label === "No face detected") {
    return "danger";
  }
  if (label === "Dim light") {
    return "warning";
  }
  return "muted";
}

// Displays a status pill with a colored indicator dot paired with a text label.
export default function StatusChip({ label, tone }) {
  const resolvedTone = tone || statusTone(label);

  return (
    <span className={`status-chip status-${resolvedTone}`}>
      <span className="status-dot" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
