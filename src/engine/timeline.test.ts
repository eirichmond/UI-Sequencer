import { describe, expect, it } from 'vitest';
import { sequenceSchema } from '../schema/project';
import { buildTimeline } from './timeline';
import { finalState, sceneContext, stateAtFrame } from './state';

const seq = (overrides: Record<string, unknown> = {}) =>
  sequenceSchema.parse({
    id: 's',
    name: 'Test',
    appId: 'ai-chat',
    renderMode: 'perfect',
    appStyle: 'light',
    durationSec: 3,
    handles: { inSec: 1, outSec: 1 },
    cursorStart: { mode: 'position', x: 100, y: 100 },
    cameraStart: { mode: 'full' },
    actions: [
      { id: 'a', gestureId: 'cursor-move', weight: 2, props: { x: 400, y: 300 } },
      { id: 'b', gestureId: 'click', weight: 1, props: {} },
    ],
    ...overrides,
  });
const start = { cursor: { x: 100, y: 100, visible: true }, camera: { zoom: 1, centreX: 960, centreY: 540 }, notices: [] };

describe('buildTimeline', () => {
  it('places actions after the in-handle, sized by weight', () => {
    const t = buildTimeline(seq(), 30);
    expect(t.inFrames).toBe(30);
    expect(t.total).toBe(150);
    expect(t.actions.map((a) => [a.start, a.frames])).toEqual([
      [30, 60],
      [90, 30],
    ]);
    expect(t.warnings).toEqual([]);
  });
  it('warns with a suggested duration when minimums do not fit', () => {
    const t = buildTimeline(seq({ durationSec: 0.3 }), 30);
    expect(t.warnings).toContainEqual({ kind: 'too-short', minSec: 0.5, durationSec: 0.3 });
  });
  it('flags unknown gestures without crashing', () => {
    const t = buildTimeline(seq({ actions: [{ id: 'x', gestureId: 'nope', weight: 1, props: {} }] }), 30);
    expect(t.warnings[0]).toMatchObject({ kind: 'unknown-gesture', gestureId: 'nope' });
  });
});

describe('handles', () => {
  it('holds the opening state, completely still, through the in-handle', () => {
    const ctx = sceneContext(seq(), 30);
    const a = stateAtFrame(ctx, start, 0);
    const b = stateAtFrame(ctx, start, 29);
    expect(a).toEqual(b);
    expect(a.cursor).toMatchObject({ x: 100, y: 100 });
  });
  it('holds the final state, completely still, through the out-handle', () => {
    const ctx = sceneContext(seq(), 30);
    const last = stateAtFrame(ctx, start, 119);
    for (const f of [120, 135, 149]) expect(stateAtFrame(ctx, start, f)).toEqual(last);
    expect(finalState(ctx, start)).toEqual(last);
    expect(last.cursor).toMatchObject({ x: 400, y: 300, pressed: false, press: 0 });
    expect(last.effects).toEqual([]);
  });
  it('a frame renders the same whether or not earlier frames were rendered', () => {
    const ctx = sceneContext(seq(), 30);
    const direct = stateAtFrame(ctx, start, 75);
    for (let f = 0; f < 75; f++) stateAtFrame(ctx, start, f);
    expect(stateAtFrame(ctx, start, 75)).toEqual(direct);
  });
});
