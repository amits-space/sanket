// Shows the live tracking numbers so you can see yaw, pitch, and pointer position.
export default function DebugPanel({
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
  cameraName,
  cameras = [],
  selectedDeviceId = "",
  onCameraChange,
}) {
  const confidencePercent = Math.round(confidence * 100);

  return (
    <aside className="debug-panel">
      <div className="camera-row">
        <span className="camera-label">Camera: </span>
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
          <span className="camera-value">{cameraName || "Front camera"}</span>
        )}
      </div>
      <p>Status: {status}</p>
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
    </aside>
  );
}
