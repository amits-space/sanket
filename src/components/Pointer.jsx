import { forwardRef } from "react";

// Draws the mouse-style arrow pointer; the top-left tip (0, 0) is the click point.
const Pointer = forwardRef(function Pointer(_, ref) {
  return (
    <div ref={ref} className="pointer" aria-hidden="true">
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 24 32"
        style={{ display: "block", overflow: "visible" }}
      >
        <path
          d="M 0 0 L 0 24 L 6 18 L 11 29 L 14.5 27.5 L 9.5 16.5 L 18 16.5 Z"
          fill="#ffffff"
          stroke="#000000"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
});

export default Pointer;
