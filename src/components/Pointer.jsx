import { forwardRef } from "react";

// Draws the red dot. The page moves it by setting left and top on this element.
const Pointer = forwardRef(function Pointer(_, ref) {
  return <div ref={ref} className="pointer" />;
});

export default Pointer;
