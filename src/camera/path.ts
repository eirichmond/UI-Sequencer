import type { FollowMove } from '../schema/project';
import type { CameraState, Rect, SceneState, TargetRect } from '../registry/types';
import type { Timeline } from '../engine/timeline';
import { clampCamera, FULL_VIEW, mixCamera, moveProgress, zoomToCamera } from './camera';
import { ease } from '../lib/easing';
import { DESKTOP_HEIGHT as H, DESKTOP_WIDTH as W } from '../schema/project';

export type CameraPathInput = {
  timeline: Timeline;
  fps: number;
  start: CameraState;
  /** Scene state at a frame, before the camera is applied. */
  stateAt: (frame: number) => SceneState;
  resolveTarget: (name: string | undefined) => TargetRect | undefined;
};

/** Time constant for follow smoothing: 0 = locked on, 1 = about 0.6s lag. */
const followAlpha = (smoothing: number, fps: number) =>
  smoothing <= 0 ? 1 : 1 - Math.exp(-1 / (fps * smoothing * 0.6));

const subjectOf = (s: SceneState, follow: FollowMove['follow']) =>
  follow === 'caret' && s.caret
    ? { x: s.caret.x, y: s.caret.y + s.caret.height / 2, caret: true }
    : { x: s.cursor.x, y: s.cursor.y, caret: false };

/** One frame of follow: pan just enough to keep the subject in the dead zone, smoothed. */
export const followStep = (cam: CameraState, subject: { x: number; y: number; caret: boolean }, move: FollowMove, zoom: number, fps: number): CameraState => {
  const fw = W / zoom;
  const fh = H / zoom;
  const dzw = (fw * move.deadZone) / 2;
  const dzh = (fh * move.deadZone) / 2;
  // Lead slightly in the direction of typing (rightwards) so text has room.
  const sx = subject.x + (move.lookAhead && subject.caret ? fw * 0.12 : 0);
  let tx = cam.centreX;
  let ty = cam.centreY;
  if (sx > tx + dzw) tx = sx - dzw;
  else if (sx < tx - dzw) tx = sx + dzw;
  if (subject.y > ty + dzh) ty = subject.y - dzh;
  else if (subject.y < ty - dzh) ty = subject.y + dzh;
  const desired = clampCamera({ zoom, centreX: tx, centreY: ty });
  const a = followAlpha(move.smoothing, fps);
  let cx = cam.centreX + (desired.centreX - cam.centreX) * a;
  let cy = cam.centreY + (desired.centreY - cam.centreY) * a;
  // Smoothing may lag, but never so far that the subject leaves the frame
  // (e.g. the caret jumping back to the start of a new line).
  const mx = fw * 0.04;
  const my = fh * 0.04;
  cx = Math.min(Math.max(cx, subject.x - fw / 2 + mx), subject.x + fw / 2 - mx);
  cy = Math.min(Math.max(cy, subject.y - fh / 2 + my), subject.y + fh / 2 - my);
  return clampCamera({ zoom, centreX: cx, centreY: cy });
};

/**
 * Pre-computes the camera for every frame of a sequence, in one pass from
 * frame 0. A pure function of the project data, so smoothing (which needs the
 * frame before) is still deterministic: every render computes the same path
 * and just looks frames up.
 */
export const computeCameraPath = ({ timeline, fps, start, stateAt, resolveTarget }: CameraPathInput): CameraState[] => {
  const path: CameraState[] = new Array(timeline.total);
  let cam = clampCamera(start);
  for (let f = 0; f < timeline.inFrames && f < timeline.total; f++) path[f] = cam;

  for (const t of timeline.actions) {
    const move = t.action.camera ?? { mode: 'hold' as const };
    const from = cam;
    let target: CameraState | null = null;
    if (move.mode === 'zoom-to') {
      let anchor: Rect | undefined;
      if (move.anchor === 'target') anchor = resolveTarget(t.action.target);
      else if (move.anchor === 'point' && move.point) anchor = { x: move.point.x, y: move.point.y, w: 0, h: 0 };
      if (!anchor) {
        // "cursor", or a target that doesn't exist: frame where the cursor ends this action.
        const end = stateAt(t.start + t.frames - 1).cursor;
        anchor = { x: end.x, y: end.y, w: 0, h: 0 };
      }
      target = zoomToCamera(anchor, move);
    } else if (move.mode === 'reset') {
      target = FULL_VIEW;
    }

    for (let i = 0; i < t.frames; i++) {
      const f = t.start + i;
      const progress = (i + 1) / t.frames;
      if ((move.mode === 'zoom-to' || move.mode === 'reset') && target) {
        cam = clampCamera(mixCamera(from, target, moveProgress(progress, move.timing, move.easing, t.frames, fps)));
      } else if (move.mode === 'follow') {
        const zoom = move.zoomPercent
          ? from.zoom * Math.pow(move.zoomPercent / 100 / from.zoom, ease('ease-in-out', progress / 0.3))
          : cam.zoom;
        cam = followStep(cam, subjectOf(stateAt(f), move.follow), move, zoom, fps);
      }
      path[f] = cam;
    }
  }
  // Out-handle: hold the final camera, completely still.
  for (let f = timeline.inFrames + timeline.actionFrames; f < timeline.total; f++) path[f] = cam;
  // Fill any gap (e.g. no actions) with the last known camera.
  for (let f = 0; f < timeline.total; f++) if (!path[f]) path[f] = f > 0 ? path[f - 1] : clampCamera(start);
  return path;
};
