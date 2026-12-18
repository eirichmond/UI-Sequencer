import type { Project, Sequence } from '../schema/project';

/** Pure edits to a project's sequence list. Ids come from `id()` so tests can fix them. */

export const blankSequence = (
  project: Project,
  app: { id: string; mode: Sequence['renderMode']; style: string },
  id: string,
): Sequence => ({
  id,
  name: 'New sequence',
  appId: app.id,
  renderMode: app.mode,
  appStyle: app.style,
  durationSec: 5,
  handles: { inSec: project.defaultHandleSec, outSec: project.defaultHandleSec },
  // A new clip carries on from the one before it.
  cursorStart: project.sequences.length ? { mode: 'match-previous' } : { mode: 'position', x: 960, y: 540 },
  cameraStart: project.sequences.length ? { mode: 'match-previous' } : { mode: 'full' },
  appProps: {},
  actions: [],
});

/** Inserts after `afterId`, or at the end. */
export const insertSequence = (project: Project, seq: Sequence, afterId?: string): Project => {
  const i = afterId ? project.sequences.findIndex((s) => s.id === afterId) : -1;
  const sequences = [...project.sequences];
  sequences.splice(i >= 0 ? i + 1 : sequences.length, 0, seq);
  return { ...project, sequences };
};

/** A copy straight after the original, with fresh ids for it and its actions. */
export const duplicateSequence = (project: Project, id: string, newId: () => string): { project: Project; copy?: Sequence } => {
  const src = project.sequences.find((s) => s.id === id);
  if (!src) return { project };
  const copy: Sequence = {
    ...structuredClone(src),
    id: newId(),
    name: `${src.name} copy`,
    actions: src.actions.map((a) => ({ ...structuredClone(a), id: newId() })),
  };
  return { project: insertSequence(project, copy, id), copy };
};

export const removeSequence = (project: Project, id: string): Project => ({
  ...project,
  sequences: project.sequences.filter((s) => s.id !== id),
});

/** Moves a sequence to index `to` (clamped). */
export const moveSequence = (project: Project, id: string, to: number): Project => {
  const from = project.sequences.findIndex((s) => s.id === id);
  if (from < 0) return project;
  const sequences = [...project.sequences];
  const [s] = sequences.splice(from, 1);
  sequences.splice(Math.max(0, Math.min(sequences.length, to)), 0, s);
  return { ...project, sequences };
};

/** A new project with one empty sequence, using the first app. */
export const blankProject = (
  app: { id: string; mode: Sequence['renderMode']; style: string },
  wallpaper: string,
  seqId: string,
): Project => {
  const project: Project = {
    id: 'untitled',
    name: 'Untitled project',
    fps: 30,
    width: 1920,
    height: 1080,
    wallpaper,
    clockTime: 'Thu 18 Dec  09:41',
    defaultHandleSec: 1,
    blinkCaretInHandles: false,
    sequences: [],
  };
  return { ...project, sequences: [blankSequence(project, app, seqId)] };
};

