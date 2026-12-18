import { describe, expect, it } from 'vitest';
import { sequenceSchema, type CameraMove } from '../schema/project';
import { cameraPath, sceneContext, stateAtFrame } from '../engine/state';
import { frameRect } from './camera';

const start = { cursor: { x: 1500, y: 400, visible: true }, camera: { zoom: 1, centreX: 960, centreY: 540 }, notices: [] };

const seq = (cams: (CameraMove | undefined)[], text = 'Write a short, friendly blurb for my WordPress plugin that schedules social posts, then suggest three names for it please.') =>
  sequenceSchema.parse({
    id: 's',
    name: 'Cam',
    appId: 'ai-chat',
    renderMode: 'perfect',
    appStyle: 'light',
    durationSec: 8,
    handles: { inSec: 1, outSec: 1 },
    cursorStart: { mode: 'position', x: 1500, y: 400 },
    cameraStart: { mode: 'full' },
    actions: [
      { id: 'm', gestureId: 'cursor-move', target: 'promptInput', weight: 1, props: {}, camera: cams[0] },
      { id: 't', gestureId: 'type-text', target: 'promptInput', weight: 2, props: { text, cps: 30, jitter: 0 }, camera: cams[1] },
      { id: 'r', gestureId: 'camera', weight: 1, props: {}, camera: cams[2] },
    ],
  });

const zoomTo: CameraMove = { mode: 'zoom-to', zoomPercent: 200, anchor: 'target', align: 'centre', paddingPx: 0, easing: 'ease-in-out', timing: 'spread' };
const follow: CameraMove = { mode: 'follow', follow: 'caret', deadZone: 0.3, smoothing: 0.3, lookAhead: true };
const reset: CameraMove = { mode: 'reset', easing: 'ease-out', timing: 'spread' };

describe('camera path', () => {
  const s = seq([zoomTo, follow, reset]);
  const ctx = sceneContext(s, 30);
  const path = cameraPath(ctx, start);
  const t = ctx.timeline;
  const [m, ty, r] = t.actions;

  it('covers every frame and holds still through both handles', () => {
    expect(path).toHaveLength(t.total);
    for (let f = 0; f < t.inFrames; f++) expect(path[f]).toEqual(start.camera);
    for (let f = t.inFrames + t.actionFrames; f < t.total; f++) expect(path[f]).toEqual(path[t.total - 1]);
  });
  it('zooms to the target by the end of the zoom-to action', () => {
    const end = path[m.start + m.frames - 1];
    expect(end.zoom).toBeCloseTo(2, 6);
    const view = frameRect(end);
    const input = ctx.layout!.targets.promptInput;
    expect(input.x + input.w / 2).toBeCloseTo(view.x + view.w / 2, 0);
  });
  it('follows the caret: pans right while typing, back left after the wrap', () => {
    const xs = path.slice(ty.start, ty.start + ty.frames).map((c) => c.centreX);
    const peak = Math.max(...xs);
    expect(peak).toBeGreaterThan(xs[0] + 50);
    expect(xs[xs.length - 1]).toBeLessThan(peak - 50);
    // The caret is always inside the frame.
    for (let f = ty.start; f < ty.start + ty.frames; f++) {
      const caret = stateAtFrame(ctx, start, f).caret;
      if (!caret) continue;
      const v = frameRect(path[f]);
      expect(caret.x).toBeGreaterThanOrEqual(v.x);
      expect(caret.x).toBeLessThanOrEqual(v.x + v.w);
    }
  });
  it('resets to the full desktop', () => {
    expect(path[r.start + r.frames - 1]).toEqual({ zoom: 1, centreX: 960, centreY: 540 });
  });
  it('stays inside the desktop on every frame', () => {
    for (const c of path) {
      const v = frameRect(c);
      expect(v.x).toBeGreaterThanOrEqual(-1e-6);
      expect(v.x + v.w).toBeLessThanOrEqual(1920 + 1e-6);
      expect(v.y).toBeGreaterThanOrEqual(-1e-6);
      expect(v.y + v.h).toBeLessThanOrEqual(1080 + 1e-6);
    }
  });
  it('is deterministic: a fresh computation gives the identical path', () => {
    const again = cameraPath(sceneContext(s, 30), start);
    expect(again).toEqual(path);
  });
  it('stateAtFrame uses the path, so any single frame matches', () => {
    const f = ty.start + 40;
    expect(stateAtFrame(sceneContext(s, 30), start, f).camera).toEqual(path[f]);
  });
});
