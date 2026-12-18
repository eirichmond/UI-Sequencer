import { describe, expect, it } from 'vitest';
import { secToFrames, sequenceFrames } from './timing';

describe('sequenceFrames', () => {
  it('adds handles either side of the action part', () => {
    expect(sequenceFrames({ durationSec: 3, handles: { inSec: 1, outSec: 1 } }, 30)).toEqual({
      inFrames: 30,
      actionFrames: 90,
      outFrames: 30,
      total: 150,
    });
  });
  it('doubles frame counts at 60fps', () => {
    expect(sequenceFrames({ durationSec: 3, handles: { inSec: 1, outSec: 0.5 } }, 60).total).toBe(60 + 180 + 30);
  });
  it('allows zero-length handles', () => {
    expect(sequenceFrames({ durationSec: 2, handles: { inSec: 0, outSec: 0 } }, 30).total).toBe(60);
  });
  it('rounds seconds to the nearest frame and never goes negative', () => {
    expect(secToFrames(1.01, 30)).toBe(30);
    expect(secToFrames(-1, 30)).toBe(0);
  });
});
