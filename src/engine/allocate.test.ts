import { describe, expect, it } from 'vitest';
import { allocateFrames } from './allocate';

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

describe('allocateFrames', () => {
  it('splits by weight', () => {
    expect(allocateFrames([1, 1], [0, 0], 100).frames).toEqual([50, 50]);
    expect(allocateFrames([1, 3], [0, 0], 100).frames).toEqual([25, 75]);
  });
  it('always sums exactly to the total', () => {
    const r = allocateFrames([1, 1, 1], [0, 0, 0], 100);
    expect(sum(r.frames)).toBe(100);
    expect(r.frames).toEqual([34, 33, 33]);
  });
  it('gives an action its minimum and shares the rest by weight', () => {
    // Typing needs 60 frames; the weights alone would give it 25.
    const r = allocateFrames([1, 1, 1, 1], [0, 60, 0, 0], 100);
    expect(r.fits).toBe(true);
    expect(r.frames).toEqual([14, 60, 13, 13]);
  });
  it('re-checks minimums after fixing one (cascading)', () => {
    const r = allocateFrames([10, 1, 1], [0, 30, 30], 90);
    expect(r.frames).toEqual([30, 30, 30]);
  });
  it('reports when minimums do not fit and squashes proportionally', () => {
    const r = allocateFrames([1, 1], [60, 60], 90);
    expect(r.fits).toBe(false);
    expect(r.minTotal).toBe(120);
    expect(r.frames).toEqual([45, 45]);
  });
  it('handles no actions', () => {
    expect(allocateFrames([], [], 90)).toEqual({ frames: [], minTotal: 0, fits: true });
  });
});
