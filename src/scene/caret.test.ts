import { describe, expect, it } from 'vitest';
import { CARET_BLINK_SEC, caretVisible } from './Cursor';

const base = { since: 100, fps: 30, inHandle: false, blinkInHandles: false };

describe('caretVisible', () => {
  it('is solid right after a keystroke, then blinks', () => {
    expect(caretVisible({ ...base, frame: 100 })).toBe(true);
    expect(caretVisible({ ...base, frame: 100 + Math.round((CARET_BLINK_SEC * 0.75) * 30) })).toBe(false);
    expect(caretVisible({ ...base, frame: 100 + Math.round(CARET_BLINK_SEC * 30) + 1 })).toBe(true);
  });
  it('stays solid and still in handles unless blinking there is turned on', () => {
    const off = 100 + Math.round(CARET_BLINK_SEC * 0.75 * 30);
    expect(caretVisible({ ...base, frame: off, inHandle: true })).toBe(true);
    expect(caretVisible({ ...base, frame: off, inHandle: true, blinkInHandles: true })).toBe(false);
  });
});
