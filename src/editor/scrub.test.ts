import { describe, expect, it } from 'vitest';
import { scrubValue } from './scrub';

describe('scrubbing number fields', () => {
  it('moves one step per few pixels and ten with Shift', () => {
    expect(scrubValue(1, 30, { step: 0.1 })).toBe(2);
    expect(scrubValue(1, -6, { step: 0.1 })).toBe(0.8);
    expect(scrubValue(180, 3, { step: 10, fast: true })).toBe(280);
    expect(scrubValue(5, 2, { step: 1 })).toBe(5);
  });
  it('stays in range and on the step grid', () => {
    expect(scrubValue(150, -600, { step: 10, min: 100, max: 400 })).toBe(100);
    expect(scrubValue(0.3, 9, { step: 0.05, max: 1 })).toBe(0.45);
    expect(scrubValue(0.95, 300, { step: 0.05, max: 1 })).toBe(1);
  });
});
