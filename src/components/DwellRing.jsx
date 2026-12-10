import { forwardRef } from "react";

// Offsets the dwell ring from the arrow tip so the ring frames the arrow body without hiding the tip.
export const DWELL_RING_OFFSET = { x: 12, y: 16 };

const RING_SIZE = 48;
const RING_RADIUS = 20;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

// Draws a 48 px circular progress ring centered on the pointer tip plus the arrow offset.
const DwellRing = forwardRef(function DwellRing(
  { progress = 0, x = 0, y = 0, visible = false },
  ref
) {
  const clamped = Math.min(1, Math.max(0, progress));
  const dashOffset = RING_CIRCUMFERENCE * (1 - clamped);

  return (
    <div
      ref={ref}
      className="dwell-ring"
      aria-hidden="true"
      style={{
        left: x + DWELL_RING_OFFSET.x + "px",
        top: y + DWELL_RING_OFFSET.y + "px",
        display: visible ? "block" : "none",
      }}
    >
      <svg width={RING_SIZE} height={RING_SIZE} viewBox="0 0 48 48">
        <circle
          cx="24"
          cy="24"
          r={RING_RADIUS}
          fill="none"
          stroke="rgba(56, 189, 248, 0.24)"
          strokeWidth="4"
        />
        <circle
          className="dwell-ring-progress"
          cx="24"
          cy="24"
          r={RING_RADIUS}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={RING_CIRCUMFERENCE}
          strokeDashoffset={dashOffset}
          transform="rotate(-90 24 24)"
        />
      </svg>
    </div>
  );
});

export default DwellRing;
