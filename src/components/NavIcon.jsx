// Renders a simple stroke icon matching the requested home navigation action.
export default function NavIcon({ name }) {
  const common = {
    className: "btn-icon",
    width: 20,
    height: 20,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
  };

  if (name === "demo") {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="12" cy="12" r="1" />
      </svg>
    );
  }

  if (name === "board") {
    return (
      <svg {...common}>
        <path d="M21 14a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2z" />
      </svg>
    );
  }

  if (name === "calibrate") {
    return (
      <svg {...common}>
        <line x1="4" y1="7" x2="20" y2="7" />
        <circle cx="9" cy="7" r="2" />
        <line x1="4" y1="12" x2="20" y2="12" />
        <circle cx="15" cy="12" r="2" />
        <line x1="4" y1="17" x2="20" y2="17" />
        <circle cx="10" cy="17" r="2" />
      </svg>
    );
  }

  if (name === "study") {
    return (
      <svg {...common}>
        <rect x="6" y="4" width="12" height="17" rx="2" />
        <path d="M9 4V3h6v1" />
        <line x1="9" y1="10" x2="15" y2="10" />
        <line x1="9" y1="14" x2="15" y2="14" />
      </svg>
    );
  }

  if (name === "tracker") {
    return (
      <svg {...common}>
        <circle cx="12" cy="9" r="5" />
        <path d="M5 20a7 7 0 0 1 14 0" />
      </svg>
    );
  }

  if (name === "results") {
    return (
      <svg {...common}>
        <line x1="6" y1="19" x2="6" y2="13" />
        <line x1="12" y1="19" x2="12" y2="8" />
        <line x1="18" y1="19" x2="18" y2="5" />
      </svg>
    );
  }

  return null;
}
