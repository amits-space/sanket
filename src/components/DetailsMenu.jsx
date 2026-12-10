import StatusChip from "./StatusChip.jsx";

/* global __APP_VERSION__ */

// Renders an expandable Details menu containing tracking status, read-only camera name, numbers, and diagnostics.
export default function DetailsMenu({
  open,
  onToggle,
  yaw = 0,
  pitch = 0,
  x = 0,
  y = 0,
  confidence = 0,
  brightness = null,
  lightingCondition = null,
  dwellMs = null,
  fps = 0,
  status = "",
  gestureStep = 0,
  cameraName = "Front camera",
  showDwellDiagnostics = false,
  dwellDistance = null,
  dwellProgress = 0,
  dwellMaxDrift = null,
  viewportWidth = 0,
  viewportHeight = 0,
  deviceKind = "laptop",
  mouthClickEnabled = false,
  mouthOpen = false,
}) {
  const confidencePercent = Math.round(confidence * 100);
  const buildVersion =
    typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "unknown";

  return (
    <aside className={open ? "details-menu card open" : "details-menu card"}>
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
          <div className="details-status-row">
            <span className="camera-label">Status</span>
            <StatusChip label={status} />
          </div>

          <div className="camera-row">
            <span className="camera-label">Camera</span>
            <span className="camera-value">
              {cameraName || "Front camera"}
            </span>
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
          {gestureStep > 0 ? <p>Gesture: {gestureStep} of 3</p> : null}
          {mouthClickEnabled ? (
            <p>Mouth: {mouthOpen ? "open" : "closed"}</p>
          ) : null}

          {showDwellDiagnostics ? (
            <>
              <p>
                Dwell distance from anchor:{" "}
                {dwellDistance !== null && dwellDistance !== undefined
                  ? `${Math.round(dwellDistance)} px`
                  : "--"}
              </p>
              <p>Dwell progress: {Number(dwellProgress || 0).toFixed(2)}</p>
              <p>
                Max drift this dwell:{" "}
                {dwellMaxDrift !== null && dwellMaxDrift !== undefined
                  ? `${Math.round(dwellMaxDrift)} px`
                  : "--"}
              </p>
              <p>
                Viewport: {viewportWidth} x {viewportHeight} px
              </p>
              <p>Device: {deviceKind}</p>
              <p>Build: {buildVersion}</p>
            </>
          ) : null}
        </div>
      ) : null}
    </aside>
  );
}
