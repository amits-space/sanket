// Extracts the integer participant number from a code like "P07", falling back to 0.
export function participantNumberFrom(code) {
  const match = String(code ?? "")
    .trim()
    .match(/^P(\d+)$/i);
  if (!match) {
    return 0;
  }
  const value = Number.parseInt(match[1], 10);
  return Number.isSafeInteger(value) ? value : 0;
}

// Returns the intended session device order: odd participants do laptop first, even do phone first.
export function getDeviceOrder(participantNumber) {
  const isOdd = Math.abs(participantNumber) % 2 === 1;
  return isOdd ? ["laptop", "phone"] : ["phone", "laptop"];
}

// Builds the ordered list of tapping blocks for one device session.
export function buildSessionPlan({
  participantNumber = 0,
  device = "laptop",
  includeDimBlocks = false,
  includeMouseBaseline = false,
}) {
  const isOdd = Math.abs(participantNumber) % 2 === 1;
  const conditionOrder = isOdd
    ? ["default", "personalized"]
    : ["personalized", "default"];

  const blocks = [];

  for (const condition of conditionOrder) {
    blocks.push({
      blockNumber: blocks.length + 1,
      condition,
      lightingMode: "off",
      difficulty: "medium",
      pointerMethod: "head",
      lightingNote: "Normal light",
    });
  }

  if (device === "laptop" && includeDimBlocks) {
    const dimOrder = isOdd ? ["off", "on"] : ["on", "off"];
    for (const lightingMode of dimOrder) {
      blocks.push({
        blockNumber: blocks.length + 1,
        condition: "personalized",
        lightingMode,
        difficulty: "medium",
        pointerMethod: "head",
        lightingNote: `Dim light (lighting mode ${lightingMode})`,
      });
    }
  }

  if (device === "laptop" && includeMouseBaseline) {
    blocks.push({
      blockNumber: blocks.length + 1,
      condition: "default",
      lightingMode: "off",
      difficulty: "medium",
      pointerMethod: "mouse",
      lightingNote: "Normal light (mouse baseline)",
    });
  }

  return blocks;
}
