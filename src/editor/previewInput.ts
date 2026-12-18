import type { Project } from '../schema/project';
import { sceneSettings, resolveStarts, type SequenceRenderProps } from '../lib/resolve';
import { sequenceFrames } from '../lib/timing';
import { allSequencesFrames, type AllSequencesProps } from '../remotion/AllSequences';
import type { PreviewMode } from './store';
import type { ScreenshotLibrary } from '../registry/apps/screenshot/schema';

/** Builds exactly the same input props the render server builds, so the
 *  Player shows what the export will contain. */
export const previewInput = (project: Project, mode: PreviewMode, index: number, library: ScreenshotLibrary = {}) => {
  const scene = sceneSettings(project);
  const starts = resolveStarts(project, library);
  const items: SequenceRenderProps[] = project.sequences.map((sequence, i) => ({
    scene,
    sequence,
    start: starts[i],
    ...(library[sequence.appId] ? { screenshotApp: library[sequence.appId] } : {}),
  }));
  if (mode === 'all') {
    const props: AllSequencesProps = { items };
    return { kind: 'all' as const, props, durationInFrames: allSequencesFrames(items) };
  }
  const props = items[index];
  return { kind: 'selected' as const, props, durationInFrames: sequenceFrames(props.sequence, project.fps).total };
};
