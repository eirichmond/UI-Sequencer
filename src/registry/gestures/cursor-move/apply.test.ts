import { describe, expect, it } from 'vitest';
import { applyCursorMove, arcPoint, cursorMoveEnd } from './apply';
import type { SceneState } from '../../types';
import type { CursorMoveProps } from './schema';

const prev: SceneState = {
  cursor: { x: 0, y: 0, visible: true, pressed: false, press: 0, kind: 'arrow' },
  camera: { zoom: 1, centreX: 960, centreY: 540 },
  app: { inputs: {}, messages: [], scroll: {} },
  effects: [],
};
const props: CursorMoveProps = { x: 400, y: 200, anchorX: 0.5, anchorY: 0.5, easing: 'linear', arc: 0, cursorOnArrive: 'auto' };
const ctx = (progress: number, over: Partial<Parameters<typeof applyCursorMove>[0]> = {}) => ({
  progress,
  frame: 0,
  fps: 30,
  durationFrames: 30,
  props,
  prev,
  seed: 's',
  ...over,
});

describe('cursor-move', () => {
  it('starts at the previous position and ends exactly at x/y', () => {
    expect(applyCursorMove(ctx(0)).cursor).toMatchObject({ x: 0, y: 0 });
    expect(applyCursorMove(ctx(1)).cursor).toMatchObject({ x: 400, y: 200 });
  });
  it('moves in a straight line with no arc and linear easing', () => {
    expect(applyCursorMove(ctx(0.5)).cursor).toMatchObject({ x: 200, y: 100 });
  });
  it('lands on the target anchor and switches to its cursor', () => {
    const target = { name: 'sendButton', kind: 'button' as const, x: 100, y: 100, w: 40, h: 40 };
    const end = applyCursorMove(ctx(1, { target }));
    expect(end.cursor).toMatchObject({ x: 120, y: 120, kind: 'pointer' });
    expect(applyCursorMove(ctx(0.5, { target })).cursor.kind).toBe('arrow');
    expect(cursorMoveEnd({ ...props, anchorX: 0 }, target)).toEqual({ x: 100, y: 120 });
  });
  it('bows the path upwards when arc is set, but keeps the end points', () => {
    const a = { x: 0, y: 500 };
    const b = { x: 1000, y: 500 };
    expect(arcPoint(a, b, 0.2, 0.5).y).toBeLessThan(500);
    expect(arcPoint(a, b, 0.2, 0)).toEqual(a);
    expect(arcPoint(a, b, 0.2, 1)).toEqual(b);
  });
  it('is pure: the same input gives the same output', () => {
    expect(applyCursorMove(ctx(0.37))).toEqual(applyCursorMove(ctx(0.37)));
  });
});
