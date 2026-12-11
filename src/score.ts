// Weighted average of 1–10 scores: sum(score × weight) / sum(weight).
// Returns null when nothing with a positive weight has been scored.
export function weightedScore(items: { score: number | undefined; weight: number }[]): number | null {
  let total = 0;
  let weights = 0;
  for (const { score, weight } of items) {
    if (score == null || weight <= 0) continue;
    total += score * weight;
    weights += weight;
  }
  return weights > 0 ? total / weights : null;
}
