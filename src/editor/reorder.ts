/**
 * Where a dragged item ends up. `from` is its index now; it was dropped on the
 * item at `over`, in the top half (`after` false) or the bottom half (true).
 * Returns the index it should have once it's been taken out and put back.
 */
export const dropIndex = (from: number, over: number, after: boolean): number => {
  const to = over + (after ? 1 : 0);
  return from < to ? to - 1 : to;
};

/** Copy of `list` with the item at `from` moved to `to` (clamped). */
export const moveItem = <T>(list: readonly T[], from: number, to: number): T[] => {
  if (from < 0 || from >= list.length) return [...list];
  const out = [...list];
  const [item] = out.splice(from, 1);
  out.splice(Math.max(0, Math.min(out.length, to)), 0, item);
  return out;
};
