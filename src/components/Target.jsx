// Draws one circular Fitts' law target, highlighted when active and dimmed otherwise.
export default function Target({ x, y, radius, active }) {
  const diameter = radius * 2;
  return (
    <div
      className={active ? "tapping-target active" : "tapping-target"}
      aria-hidden="true"
      style={{
        left: x + "px",
        top: y + "px",
        width: diameter + "px",
        height: diameter + "px",
      }}
    />
  );
}
