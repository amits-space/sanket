const TRIAL_HEADERS = [
  "participantId",
  "device",
  "condition",
  "lightingMode",
  "lightingCondition",
  "block",
  "difficulty",
  "D",
  "W",
  "trialIndex",
  "targetIndex",
  "startTime",
  "endTime",
  "MT",
  "hit",
  "endpointX",
  "endpointY",
  "endpointDeviation",
  "endpointOffset",
  "pointerMethod",
  "dwellMs",
  "settingsAlpha",
  "settingsDeadZone",
  "settingsRangeYaw",
  "settingsRangePitch",
  "settingsDwellMs",
];

const BLOCK_HEADERS = [
  "participantId",
  "device",
  "condition",
  "lightingMode",
  "lightingCondition",
  "difficulty",
  "D",
  "W",
  "n",
  "misses",
  "errorRate",
  "meanMT",
  "meanWe",
  "meanIDe",
  "TP",
];

const SUS_HEADERS = ["participantId", "device", "sus", "date"];

// Formats one CSV cell, quoting text fields and escaping internal double quotes.
function formatCsvCell(value) {
  if (value === null || value === undefined) {
    return "";
  }
  if (typeof value === "string") {
    return `"${value.replace(/"/g, '""')}"`;
  }
  if (typeof value === "boolean") {
    return value ? "true" : "false";
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : "";
  }
  return `"${String(value).replace(/"/g, '""')}"`;
}

// Joins a header array and data rows into a standard newline-separated CSV string.
function buildCsv(headers, rows) {
  const lines = [headers.map((h) => formatCsvCell(h)).join(",")];
  for (const row of rows) {
    lines.push(row.map((cell) => formatCsvCell(cell)).join(","));
  }
  return lines.join("\n");
}

// Converts an array of trial records into a CSV string with a quoted header row.
export function trialsToCsv(trials = []) {
  const rows = trials.map((t) => {
    const snap = t.settingsSnapshot || {};
    return [
      t.participantId ?? "",
      t.device ?? "",
      t.condition ?? "",
      t.lightingMode ?? "",
      t.lightingCondition ?? "",
      t.block ?? "",
      t.difficulty ?? "",
      t.D ?? "",
      t.W ?? "",
      t.trialIndex ?? "",
      t.targetIndex ?? "",
      t.startTime ?? "",
      t.endTime ?? "",
      t.MT ?? "",
      Boolean(t.hit),
      t.endpointX ?? "",
      t.endpointY ?? "",
      t.endpointDeviation ?? "",
      t.endpointOffset ?? "",
      t.pointerMethod ?? "",
      t.dwellMs ?? "",
      snap.alpha ?? "",
      snap.deadZone ?? "",
      snap.rangeYaw ?? "",
      snap.rangePitch ?? "",
      snap.dwellMs ?? "",
    ];
  });

  return buildCsv(TRIAL_HEADERS, rows);
}

// Converts an array of summarized block rows into a CSV string.
export function blocksToCsv(blocks = []) {
  const rows = blocks.map((b) => [
    b.participantId ?? "",
    b.device ?? "",
    b.condition ?? "",
    b.lightingMode ?? "",
    b.lightingCondition ?? "",
    b.difficulty ?? "",
    b.D ?? "",
    b.W ?? "",
    b.n ?? "",
    b.misses ?? "",
    b.errorRate ?? "",
    b.meanMT ?? "",
    b.meanWe ?? "",
    b.meanIDe ?? "",
    b.TP ?? "",
  ]);

  return buildCsv(BLOCK_HEADERS, rows);
}

// Converts an array of SUS session scores into a CSV string.
export function susToCsv(rows = []) {
  const formatted = rows.map((r) => [
    r.participantId ?? "",
    r.device ?? "",
    r.sus ?? r.score ?? "",
    r.date ?? "",
  ]);

  return buildCsv(SUS_HEADERS, formatted);
}

// Triggers a browser file download for a CSV string.
export function downloadCsv(filename, csvText) {
  const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
