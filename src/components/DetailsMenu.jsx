/* global __APP_VERSION__ */

// Renders an expandable Details menu containing tracking status, camera picker, numbers, and dwell diagnostics.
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
  cameras = [],
  selectedDeviceId = "",
  onCameraChange,
  showDwellDiagnostics = false,
  dwellDistance = null,
  dwellProgress = 0,
  dwellMaxDrift = null,
  viewportWidth = 0,
  viewportHeight = 0,
  deviceKind = "laptop",
  mouthClickEnabled = false,
  onToggleMouthClick,
  mouthOpen = false,
}) {
  const confidencePercent = Math.round(confidence * 100);
  const buildVersion =
    typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "unknown";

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

          {onCameraChange ? (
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
          ) : null}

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

          {onToggleMouthClick ? (
            <button
              type="button"
              className="secondary-btn details-action-btn"
              onClick={onToggleMouthClick}
            >
              Mouth click: {mouthClickEnabled ? "on" : "off"}
            </button>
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
