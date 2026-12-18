import { describe, expect, it } from 'vitest';
import { applyClick } from './apply';
import { gestureCtx } from '../testing';
import type { SceneState, TargetRect } from '../../types';

const prev: SceneState = {
  cursor: { x: 50, y: 60, visible: true, pressed: false, press: 0, kind: 'pointer' },
  camera: { zoom: 1, centreX: 960, centreY: 540 },
  app: { inputs: {}, messages: [], scroll: {} },
  effects: [],
};
const props = { ripple: true, pressTarget: true, focusTarget: true, pressAt: 0.2, releaseAt: 0.5 };
const button = { name: 'sendButton', kind: 'button' as const, x: 0, y: 0, w: 10, h: 10 };
const input = { name: 'promptInput', kind: 'text-input' as const, x: 0, y: 0, w: 10, h: 10 };
const run = (progress: number, target: TargetRect = button) =>
  applyClick(gestureCtx(props, { progress, target, prev }));

describe('click', () => {
  it('presses between pressAt and releaseAt', () => {
    expect(run(0.1).cursor.pressed).toBe(false);
    expect(run(0.3).cursor.pressed).toBe(true);
    expect(run(0.3).app.pressed).toBe('sendButton');
    expect(run(0.7).cursor.pressed).toBe(false);
    expect(run(0.7).app.pressed).toBeUndefined();
  });
  it('ends released with no ripple left over', () => {
    const end = run(1);
    expect(end.cursor.press).toBe(0);
    expect(end.effects).toEqual([]);
  });
  it('shows a ripple at the cursor during the click', () => {
    expect(run(0.5).effects[0]).toMatchObject({ kind: 'ripple', x: 50, y: 60 });
  });
  it('focuses text inputs', () => {
    expect(run(0.1, input).app.focused).toBeUndefined();
    expect(run(0.6, input).app.focused).toBe('promptInput');
  });
  it('records the click once it lands, latest last', () => {
    expect(run(0.1).app.clicked).toBeUndefined();
    const twice = applyClick(gestureCtx(props, { progress: 0.6, target: button, prev: { ...prev, app: { ...prev.app, clicked: ['sendButton', 'promptInput'] } } }));
    expect(twice.app.clicked).toEqual(['promptInput', 'sendButton']);
  });
});
