import { describe, expect, it } from 'vitest';
import { applyScroll } from './apply';
import { blankState, gestureCtx } from '../testing';
import type { TargetRect } from '../../types';

const list: TargetRect = { name: 'list', kind: 'scrollable', x: 0, y: 0, w: 100, h: 100, scrollMax: 400 };

describe('scroll', () => {
  it('eases from the current offset to the target percentage', () => {
    const prev = blankState();
    prev.app.scroll = { list: 100 };
    const at = (progress: number) =>
      applyScroll(gestureCtx({ toPercent: 50, easing: 'linear' as const }, { progress, target: list, prev })).app.scroll.list;
    expect(at(0)).toBe(100);
    expect(at(0.5)).toBe(150);
    expect(at(1)).toBe(200);
  });

  it('does nothing when the target cannot scroll', () => {
    const prev = blankState();
    const s = applyScroll(gestureCtx({ toPercent: 100, easing: 'linear' as const }, { progress: 1, target: { ...list, scrollMax: 0 }, prev }));
    expect(s).toBe(prev);
  });
});
