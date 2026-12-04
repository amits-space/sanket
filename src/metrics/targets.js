export const DIFFICULTY_FRACTIONS = {
  easy: { D: 0.6, W: 0.12 },
  medium: { D: 0.6, W: 0.06 },
  hard: { D: 0.6, W: 0.03 },
};

export const TARGET_COUNT = 9;

// Builds 9 circular targets on a centered circle of diameter D for the given difficulty and screen size.
export function buildTargets(difficulty, width, height) {
  const fractions = DIFFICULTY_FRACTIONS[difficulty];
  if (!fractions) {
    throw new Error(`Unknown difficulty level: ${difficulty}`);
  }

  const base = Math.min(width, height);
  const D = fractions.D * base;
  const W = fractions.W * base;
  const circleRadius = D / 2;
  const targetRadius = W / 2;
  const cx = width / 2;
  const cy = height / 2;
  const stepDeg = 360 / TARGET_COUNT;

  const targets = [];
  for (let index = 0; index < TARGET_COUNT; index += 1) {
    const angleRad = ((-90 + index * stepDeg) * Math.PI) / 180;
    targets.push({
      index,
      x: cx + circleRadius * Math.cos(angleRad),
      y: cy + circleRadius * Math.sin(angleRad),
      radius: targetRadius,
    });
  }

  return { D, W, targets };
}

// Returns a unit vector pointing from fromTarget to toTarget.
export function movementAxis(fromTarget, toTarget) {
  const dx = toTarget.x - fromTarget.x;
  const dy = toTarget.y - fromTarget.y;
  const length = Math.hypot(dx, dy);

  if (length < 1e-9) {
    return { x: 1, y: 0 };
  }

  return { x: dx / length, y: dy / length };
}

// Evaluates a selection point against a target and movement axis for hit, deviation, and offset.
export function evaluateSelection(click, target, axis) {
  const dx = click.x - target.x;
  const dy = click.y - target.y;
  const distance = Math.hypot(dx, dy);

  return {
    hit: distance <= target.radius,
    endpointDeviation: dx * axis.x + dy * axis.y,
    endpointOffset: dx * -axis.y + dy * axis.x,
  };
}
