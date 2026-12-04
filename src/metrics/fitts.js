import { standardDeviation } from "../settings/calibrate.js";

const EFFECTIVE_WIDTH_FACTOR = 4.133;

// Computes the Fitts' law Index of Difficulty ID = log2(D / W + 1).
export function computeIndexOfDifficulty(D, W) {
  if (!Number.isFinite(D) || !Number.isFinite(W) || W <= 0 || D <= 0) {
    return null;
  }
  return Math.log2(D / W + 1);
}

// Computes ISO 9241-9 block metrics from an array of trial records.
// meanMT is returned in milliseconds and converted to seconds for TP (bits per second).
export function computeBlockMetrics(trials) {
  if (!Array.isArray(trials) || trials.length === 0) {
    return {
      n: 0,
      misses: 0,
      errorRate: 0,
      meanMT: 0,
      meanWe: 0,
      meanIDe: null,
      TP: null,
    };
  }

  const n = trials.length;
  const misses = trials.filter((t) => !t.hit).length;
  const errorRate = misses / n;

  const mtMsList = trials.map((t) =>
    Number.isFinite(t.endTime) && Number.isFinite(t.startTime)
      ? t.endTime - t.startTime
      : Number(t.MT) || 0
  );
  const meanMT = mtMsList.reduce((sum, v) => sum + v, 0) / n;

  const deviations = trials
    .map((t) => t.endpointDeviation)
    .filter((v) => Number.isFinite(v));

  if (deviations.length !== n) {
    return {
      n,
      misses,
      errorRate,
      meanMT,
      meanWe: null,
      meanIDe: null,
      TP: null,
    };
  }

  const sd = standardDeviation(deviations);
  const meanWe = EFFECTIVE_WIDTH_FACTOR * sd;

  if (!Number.isFinite(meanWe) || meanWe <= 0) {
    return {
      n,
      misses,
      errorRate,
      meanMT,
      meanWe: 0,
      meanIDe: null,
      TP: null,
    };
  }

  const ides = trials.map((t) => computeIndexOfDifficulty(t.D, meanWe));
  if (ides.some((v) => v === null)) {
    return {
      n,
      misses,
      errorRate,
      meanMT,
      meanWe,
      meanIDe: null,
      TP: null,
    };
  }

  const meanIDe = ides.reduce((sum, v) => sum + v, 0) / n;
  const meanMtSeconds = meanMT / 1000;
  const TP = meanMtSeconds > 0 ? meanIDe / meanMtSeconds : null;

  return {
    n,
    misses,
    errorRate,
    meanMT,
    meanWe,
    meanIDe,
    TP,
  };
}
