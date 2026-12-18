import { describe, expect, it } from 'vitest';
import { dropIndex, moveItem } from './reorder';

describe('drag reorder', () => {
  it('works out the final index from the drop position', () => {
    expect(dropIndex(0, 2, false)).toBe(1); // a dropped above c: b a c
    expect(dropIndex(0, 2, true)).toBe(2); // a dropped below c: b c a
    expect(dropIndex(2, 0, false)).toBe(0); // c above a: c a b
    expect(dropIndex(2, 0, true)).toBe(1); // c below a: a c b
    expect(dropIndex(1, 1, true)).toBe(1); // onto itself: no change
  });
  it('moves items', () => {
    expect(moveItem(['a', 'b', 'c'], 0, dropIndex(0, 2, true))).toEqual(['b', 'c', 'a']);
    expect(moveItem(['a', 'b', 'c'], 2, dropIndex(2, 0, false))).toEqual(['c', 'a', 'b']);
    expect(moveItem(['a', 'b'], 5, 0)).toEqual(['a', 'b']);
  });
});
