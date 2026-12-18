import { describe, expect, it } from 'vitest';
import { projectSchema, type Project } from '../schema/project';
import { resolveStarts } from './resolve';
import demo from '../../projects/demo.json';

const base = projectSchema.parse(demo);
const withSeqs = (patches: Partial<Project['sequences'][number]>[]): Project => ({
  ...base,
  sequences: patches.map((p, i) => ({ ...base.sequences[0], id: `s${i}`, actions: [], ...p })),
});

describe('resolveStarts', () => {
  it("starts match-previous where the previous sequence's actions left the cursor", () => {
    const [, b] = resolveStarts(
      withSeqs([
        {
          cursorStart: { mode: 'position', x: 0, y: 0 },
          actions: [{ id: 'm', gestureId: 'cursor-move', weight: 1, props: { x: 640, y: 360 } }],
        },
        { cursorStart: { mode: 'match-previous' } },
      ]),
    );
    expect(b.cursor).toEqual({ x: 640, y: 360, visible: true });
  });
  it('uses explicit cursor positions and full camera', () => {
    const [s] = resolveStarts(withSeqs([{ cursorStart: { mode: 'position', x: 10, y: 20 }, cameraStart: { mode: 'full' } }]));
    expect(s.cursor).toEqual({ x: 10, y: 20, visible: true });
    expect(s.camera).toEqual({ zoom: 1, centreX: 960, centreY: 540 });
  });
  it('carries cursor and camera into match-previous', () => {
    const [, b] = resolveStarts(
      withSeqs([
        { cursorStart: { mode: 'position', x: 100, y: 200 }, cameraStart: { mode: 'custom', zoom: 2, centreX: 500, centreY: 400 } },
        { cursorStart: { mode: 'match-previous' }, cameraStart: { mode: 'match-previous' } },
      ]),
    );
    expect(b.cursor).toEqual({ x: 100, y: 200, visible: true });
    expect(b.camera).toEqual({ zoom: 2, centreX: 500, centreY: 400 });
    expect(b.notices).toEqual([]);
  });
  it('falls back to screen centre with a notice when the previous cursor was hidden', () => {
    const [, b] = resolveStarts(withSeqs([{ cursorStart: { mode: 'hidden' } }, { cursorStart: { mode: 'match-previous' } }]));
    expect(b.cursor).toEqual({ x: 960, y: 540, visible: true });
    expect(b.notices[0]).toMatch(/hidden/);
  });
});
