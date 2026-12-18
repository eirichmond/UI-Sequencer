import { describe, expect, it } from 'vitest';
import { projectSchema, type Project } from '../schema/project';
import { resolveStarts, sequenceRenderProps } from './resolve';
import { sceneContext, stateAtFrame } from '../engine/state';
import { previewInput } from '../editor/previewInput';
import demo from '../../projects/demo.json';

const base = projectSchema.parse(demo);
// Clip 1 is the demo (ends zoomed back out after a reply); clip 2 zooms in and
// leaves the camera there; clip 3 carries on from it.
const project: Project = {
  ...base,
  sequences: [
    base.sequences[0],
    {
      ...base.sequences[0],
      id: 's2',
      name: 'Two',
      durationSec: 3,
      cursorStart: { mode: 'match-previous' },
      cameraStart: { mode: 'match-previous' },
      actions: [
        {
          id: 'z',
          gestureId: 'cursor-move',
          target: 'sendButton',
          weight: 1,
          props: {},
          camera: { mode: 'zoom-to', zoomPercent: 250, anchor: 'target', align: 'centre', paddingPx: 40, easing: 'ease-in-out', timing: 'spread' },
        },
      ],
    },
    { ...base.sequences[0], id: 's3', name: 'Three', durationSec: 2, cursorStart: { mode: 'match-previous' }, cameraStart: { mode: 'match-previous' }, actions: [] },
  ],
};

describe('continuity between sequences', () => {
  it("starts each match-previous clip exactly where the last frame of the clip before ended", () => {
    const starts = resolveStarts(project);
    for (let i = 1; i < project.sequences.length; i++) {
      const prevCtx = sceneContext(project.sequences[i - 1], project.fps);
      const last = stateAtFrame(prevCtx, starts[i - 1], prevCtx.timeline.total - 1);
      const first = stateAtFrame(sceneContext(project.sequences[i], project.fps), starts[i], 0);
      expect({ x: first.cursor.x, y: first.cursor.y }).toEqual({ x: last.cursor.x, y: last.cursor.y });
      expect(first.camera).toEqual(last.camera);
    }
    // And clip 3 really does start zoomed in, so this isn't trivially full view.
    expect(starts[2].camera.zoom).toBeCloseTo(2.5);
  });

  it('gives a sequence the same render props alone as inside All sequences', () => {
    const all = previewInput(project, 'all', 0);
    project.sequences.forEach((_, i) => {
      const alone = previewInput(project, 'selected', i);
      expect(alone.props).toEqual(sequenceRenderProps(project, i));
      if (all.kind === 'all') expect(all.props.items[i]).toEqual(alone.props);
    });
  });
});
