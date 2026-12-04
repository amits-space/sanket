// Renders an expandable Details menu containing tracking status, camera picker, numbers, and gesture progress.
export default function DetailsMenu({
  open,
  onToggle,
  yaw,
  pitch,
  x,
  y,
  confidence,
  brightness,
  lightingCondition,
  dwellMs,
  fps,
  status,
  gestureStep = 0,
  cameraName,
  cameras = [],
  selectedDeviceId = "",
  onCameraChange,
}) {
  const confidencePercent = Math.round(confidence * 100);

  return (
    <aside className={open ? "details-menu open" : "details-menu"}>
      <button
        type="button"
        className="details-toggle"
        aria-expanded={open}
        aria-controls="details-menu-body"
        onClick={onToggle}
      >
        <span>Details</span>
        <span
          className={open ? "details-chevron open" : "details-chevron"}
          aria-hidden="true"
        >
          ▾
        </span>
      </button>

      {open ? (
        <div id="details-menu-body" className="details-body">
          <p>Status: {status}</p>

          <div className="camera-row">
            <span className="camera-label">Camera</span>
            {cameras.length > 1 ? (
              <select
                className="camera-select"
                value={selectedDeviceId}
                onChange={onCameraChange}
                aria-label="Select Camera"
              >
                {cameras.map((cam, idx) => (
                  <option key={cam.deviceId || idx} value={cam.deviceId}>
                    {cam.label || `Camera ${idx + 1}`}
                  </option>
                ))}
              </select>
            ) : (
              <span className="camera-value">
                {cameraName || "Front camera"}
              </span>
            )}
          </div>

          <p>Yaw: {Number(yaw).toFixed(2)}</p>
          <p>Pitch: {Number(pitch).toFixed(2)}</p>
          <p>Pointer x: {Math.round(x)}</p>
          <p>Pointer y: {Math.round(y)}</p>
          <p>Confidence: {confidencePercent}%</p>
          <p>
            Brightness:{" "}
            {brightness === null || brightness === undefined
              ? "--"
              : Math.round(brightness)}
            {lightingCondition ? ` (${lightingCondition})` : ""}
          </p>
          <p>Dwell: {dwellMs ? `${Math.round(dwellMs)} ms` : "--"}</p>
          <p>FPS: {fps}</p>
          {gestureStep > 0 ? (
            <p>Gesture: {gestureStep} of 4</p>
          ) : null}
        </div>
      ) : null}
    </aside>
  );
}
