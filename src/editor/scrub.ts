/** Decimal places in a step, so scrubbed values stay tidy (0.1 + 0.2 = 0.3, not 0.30000000000000004). */
export const stepDecimals = (step: number) => (String(step).split('.')[1] ?? '').length;

/** Pixels of horizontal drag per step. */
export const PX_PER_STEP = 3;

/**
 * The value after dragging `dx` pixels from `start`. One step per few pixels,
 * ten steps with Shift. Snaps to the step grid and stays within min/max.
 */
export const scrubValue = (
  start: number,
  dx: number,
  { step, fast = false, min, max }: { step: number; fast?: boolean; min?: number; max?: number },
): number => {
  const steps = Math.trunc(dx / PX_PER_STEP) * (fast ? 10 : 1);
  let v = Math.round((start + steps * step) / step) * step;
  if (min !== undefined) v = Math.max(min, v);
  if (max !== undefined) v = Math.min(max, v);
  return Number(v.toFixed(stepDecimals(step)));
};
