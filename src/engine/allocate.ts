/**
 * Splits `total` frames between actions in proportion to their weights, while
 * giving every action at least its minimum. Pure and integer-exact: the
 * result always sums to `total` (when there is at least one action).
 */
export type Allocation = {
  frames: number[];
  /** Sum of the minimums. */
  minTotal: number;
  /** False when the minimums don't fit; the actions are then squashed
   *  proportionally to their minimums and the editor shows a warning. */
  fits: boolean;
};

const integerise = (shares: number[], total: number, floors: number[]): number[] => {
  const out = shares.map((s, i) => Math.max(floors[i], Math.floor(s)));
  let left = total - out.reduce((a, b) => a + b, 0);
  // Hand out remaining frames by largest fractional part, earliest first on ties.
  const order = shares.map((s, i) => ({ i, frac: s - Math.floor(s) })).sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (let k = 0; left > 0 && order.length > 0; k = (k + 1) % order.length) {
    out[order[k].i]++;
    left--;
  }
  // If floors pushed us over (only when squashing), take frames back from the largest.
  while (left < 0) {
    let max = 0;
    for (let i = 1; i < out.length; i++) if (out[i] > out[max]) max = i;
    if (out[max] <= 0) break;
    out[max]--;
    left++;
  }
  return out;
};

export const allocateFrames = (weights: number[], minFrames: number[], total: number): Allocation => {
  const n = weights.length;
  const minTotal = minFrames.reduce((a, b) => a + b, 0);
  if (n === 0) return { frames: [], minTotal: 0, fits: true };

  if (minTotal > total) {
    const shares = minFrames.map((m) => (minTotal === 0 ? total / n : (m / minTotal) * total));
    return { frames: integerise(shares, total, new Array(n).fill(0)), minTotal, fits: false };
  }

  const w = weights.map((x) => (x > 0 ? x : 0));
  const fixed = new Array<boolean>(n).fill(false);
  let shares = new Array<number>(n).fill(0);
  // Fix any action whose proportional share is below its minimum, then
  // re-split what's left among the rest. At most n rounds.
  for (let round = 0; round <= n; round++) {
    const fixedFrames = minFrames.reduce((a, m, i) => (fixed[i] ? a + m : a), 0);
    const free = total - fixedFrames;
    const wsum = w.reduce((a, x, i) => (fixed[i] ? a : a + x), 0);
    const freeCount = fixed.filter((f) => !f).length;
    shares = w.map((x, i) => (fixed[i] ? minFrames[i] : wsum > 0 ? (free * x) / wsum : free / Math.max(1, freeCount)));
    let changed = false;
    shares.forEach((s, i) => {
      if (!fixed[i] && s < minFrames[i]) {
        fixed[i] = true;
        changed = true;
      }
    });
    if (!changed) break;
  }
  return { frames: integerise(shares, total, minFrames), minTotal, fits: true };
};
