// Builds a tracker-shaped sample object from mouse or touch pointer coordinates.
export function buildMouseSample(x, y, timestamp = 0) {
  return {
    x,
    y,
    yaw: 0,
    pitch: 0,
    confidence: 1,
    brightness: null,
    timestamp,
  };
}

// Listens for pointermove events on element, emits tracker samples via onFrame, and returns stop().
export function createMouseSource(element, onFrame) {
  if (!element || typeof element.addEventListener !== "function") {
    return () => {};
  }

  // Converts a browser pointermove event into a sample and forwards it to onFrame.
  function handlePointerMove(event) {
    const timestamp =
      typeof performance !== "undefined" ? performance.now() : Date.now();
    onFrame(buildMouseSample(event.clientX, event.clientY, timestamp));
  }

  element.addEventListener("pointermove", handlePointerMove);

  // Detaches the pointermove listener when mouse mode stops.
  return function stop() {
    element.removeEventListener("pointermove", handlePointerMove);
  };
}
