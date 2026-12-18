import { DESKTOP_HEIGHT, DESKTOP_WIDTH, type Project, type Sequence } from '../schema/project';
import { finalState, sceneContext } from '../engine/state';
import type { ScreenshotAppDef, ScreenshotLibrary } from '../registry/apps/screenshot/schema';

/** Concrete starting state for one sequence. `match-previous` is resolved in
 *  the editor before rendering, so a composition never reads another sequence. */
export type ResolvedStart = {
  cursor: { x: number; y: number; visible: boolean };
  camera: { zoom: number; centreX: number; centreY: number };
  notices: string[];
};

/** Project-level settings a sequence needs to render (no other sequences). */
export type SceneSettings = {
  fps: number;
  wallpaper: string;
  clockTime: string;
  blinkCaretInHandles: boolean;
};

export type SequenceRenderProps = {
  scene: SceneSettings;
  sequence: Sequence;
  start: ResolvedStart;
  /** The Simple app's definition when the sequence uses one. Travels with
   *  the props so the renderer never reads the library itself. */
  screenshotApp?: ScreenshotAppDef;
};

export const FULL_CAMERA = { zoom: 1, centreX: DESKTOP_WIDTH / 2, centreY: DESKTOP_HEIGHT / 2 };
export const SCREEN_CENTRE = { x: DESKTOP_WIDTH / 2, y: DESKTOP_HEIGHT / 2 };

export const sceneSettings = (project: Project): SceneSettings => ({
  fps: project.fps,
  wallpaper: project.wallpaper,
  clockTime: project.clockTime,
  blinkCaretInHandles: project.blinkCaretInHandles,
});

/** Where a sequence leaves the cursor and camera after its last action. */
export const endState = (project: Project, seq: Sequence, start: ResolvedStart, library: ScreenshotLibrary = {}): ResolvedStart => {
  const end = finalState(sceneContext(seq, project.fps, library[seq.appId]), start);
  return {
    cursor: { x: end.cursor.x, y: end.cursor.y, visible: end.cursor.visible },
    camera: { ...end.camera },
    notices: [],
  };
};

/** Resolves every sequence's starting state in order. */
export const resolveStarts = (project: Project, library: ScreenshotLibrary = {}): ResolvedStart[] => {
  const out: ResolvedStart[] = [];
  project.sequences.forEach((seq, i) => {
    const prev = i > 0 ? endState(project, project.sequences[i - 1], out[i - 1], library) : null;
    const notices: string[] = [];

    let cursor: ResolvedStart['cursor'];
    if (seq.cursorStart.mode === 'hidden') {
      cursor = { ...SCREEN_CENTRE, visible: false };
    } else if (seq.cursorStart.mode === 'position') {
      cursor = { x: seq.cursorStart.x, y: seq.cursorStart.y, visible: true };
    } else if (!prev) {
      cursor = { ...SCREEN_CENTRE, visible: true };
      notices.push('First sequence has no previous cursor, starting at screen centre.');
    } else if (!prev.cursor.visible) {
      cursor = { ...SCREEN_CENTRE, visible: true };
      notices.push("Previous sequence's cursor was hidden, starting at screen centre.");
    } else {
      cursor = { ...prev.cursor };
    }

    let camera: ResolvedStart['camera'];
    if (seq.cameraStart.mode === 'full') {
      camera = { ...FULL_CAMERA };
    } else if (seq.cameraStart.mode === 'custom') {
      camera = { zoom: seq.cameraStart.zoom, centreX: seq.cameraStart.centreX, centreY: seq.cameraStart.centreY };
    } else if (!prev) {
      camera = { ...FULL_CAMERA };
      notices.push('First sequence has no previous camera, starting at full desktop.');
    } else {
      camera = { ...prev.camera };
    }

    out.push({ cursor, camera, notices });
  });
  return out;
};

export const sequenceRenderProps = (project: Project, index: number, library: ScreenshotLibrary = {}): SequenceRenderProps => {
  const sequence = project.sequences[index];
  return {
    scene: sceneSettings(project),
    sequence,
    start: resolveStarts(project, library)[index],
    ...(library[sequence.appId] ? { screenshotApp: library[sequence.appId] } : {}),
  };
};
