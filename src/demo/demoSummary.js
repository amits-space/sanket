import { computeBlockMetrics } from "../metrics/fitts.js";

// Summarizes one quick-demo round into hits, total, error rate percentage, and mean movement time.
export function buildDemoSummary(trials) {
  if (!Array.isArray(trials) || trials.length === 0) {
    return {
      total: 0,
      hits: 0,
      misses: 0,
      errorRatePercent: null,
      meanMtMs: null,
    };
  }

  const metrics = computeBlockMetrics(trials);
  const hits = metrics.n - metrics.misses;

  return {
    total: metrics.n,
    hits,
    misses: metrics.misses,
    errorRatePercent: Math.round(metrics.errorRate * 100),
    meanMtMs: Number.isFinite(metrics.meanMT) ? Math.round(metrics.meanMT) : null,
  };
}
