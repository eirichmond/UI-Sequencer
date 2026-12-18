import type { Sequence } from '../schema/project';
import type { ResolvedStart } from '../lib/resolve';
import { resolveApp } from '../registry/apps';
import type { ScreenshotAppDef } from '../registry/apps/screenshot/schema';
import { emptyAppState, type AppLayout, type AppModule, type CameraState, type SceneState, type TargetRect } from '../registry/types';
import { actionSeed, buildTimeline, type Timeline } from './timeline';
import { computeCameraPath } from '../camera/path';

export type SceneContext = {
  sequence: Sequence;
  fps: number;
  app: AppModule | undefined;
  appProps: Record<string, unknown>;
  layout: AppLayout | undefined;
  timeline: Timeline;
};

/** Parses the app's props (defaults filled in). Invalid props fall back to defaults. */
export const appPropsFor = (app: AppModule, sequence: Sequence): Record<string, unknown> => {
  const r = app.schema.safeParse({ ...(app.defaultProps as object), ...sequence.appProps });
  return (r.success ? r.data : app.defaultProps) as Record<string, unknown>;
};

/** `screenshot` is the sequence's Simple app definition, if it has one. */
export const sceneContext = (sequence: Sequence, fps: number, screenshot?: ScreenshotAppDef): SceneContext => {
  const app = resolveApp(sequence.appId, sequence.renderMode, screenshot);
  const appProps = app ? appPropsFor(app, sequence) : {};
  return {
    sequence,
    fps,
    app,
    appProps,
    layout: app?.layout(appProps),
    timeline: buildTimeline(sequence, fps),
  };
};

export const resolveTarget = (ctx: SceneContext, name: string | undefined): TargetRect | undefined => {
  if (!name || !ctx.app || !ctx.layout) return undefined;
  const def = ctx.app.targets.find((t) => t.name === name);
  const rect = ctx.layout.targets[name];
  return def && rect
    ? { ...rect, name, kind: def.kind, textStyle: ctx.layout.textStyles?.[name], scrollMax: ctx.layout.scrollMax?.[name] }
    : undefined;
};

export const initialState = (ctx: SceneContext, start: ResolvedStart): SceneState => ({
  cursor: { x: start.cursor.x, y: start.cursor.y, visible: start.cursor.visible, pressed: false, press: 0, kind: 'arrow' },
  camera: { ...start.camera },
  app: { ...emptyAppState(), ...(ctx.app?.initialState?.(ctx.appProps as never) ?? {}) },
  effects: [],
});

/**
 * Pure: the scene at a frame, before the camera. Runs every finished action at
 * progress 1, the current one at its progress, and stops. Nothing depends on
 * earlier frames, so any frame can be rendered on its own, in any order.
 */
export const rawStateAtFrame = (ctx: SceneContext, start: ResolvedStart, frame: number): SceneState => {
  let state = initialState(ctx, start);
  for (const t of ctx.timeline.actions) {
    if (frame < t.start || !t.gesture) break;
    const progress = t.frames <= 0 ? 1 : Math.min(1, (frame - t.start + 1) / t.frames);
    // Effects (ripples) belong to the action that made them.
    state = t.gesture.apply({
      progress,
      frame,
      fps: ctx.fps,
      durationFrames: t.frames,
      props: t.props,
      target: resolveTarget(ctx, t.action.target),
      prev: { ...state, effects: [] },
      seed: actionSeed(ctx.sequence.id, t.action.id),
      targetByName: (name) => resolveTarget(ctx, name),
      startFrame: t.start,
    });
    if (progress < 1) break;
  }
  return state;
};

/** The state after every action has finished: what the out-handle holds. */
export const finalState = (ctx: SceneContext, start: ResolvedStart): SceneState =>
  stateAtFrame(ctx, start, ctx.timeline.total - 1);

// Camera paths are computed once per (sequence context, start) and reused for
// every frame. Keyed weakly so old contexts are garbage collected.
const pathCache = new WeakMap<SceneContext, Map<string, CameraState[]>>();

export const cameraPath = (ctx: SceneContext, start: ResolvedStart): CameraState[] => {
  let byStart = pathCache.get(ctx);
  if (!byStart) {
    byStart = new Map();
    pathCache.set(ctx, byStart);
  }
  const key = JSON.stringify(start);
  let path = byStart.get(key);
  if (!path) {
    path = computeCameraPath({
      timeline: ctx.timeline,
      fps: ctx.fps,
      start: start.camera,
      stateAt: (f) => rawStateAtFrame(ctx, start, f),
      resolveTarget: (name) => resolveTarget(ctx, name),
    });
    byStart.set(key, path);
  }
  return path;
};

/** Pure: the full scene at a frame, camera included. */
export const stateAtFrame = (ctx: SceneContext, start: ResolvedStart, frame: number): SceneState => {
  const state = rawStateAtFrame(ctx, start, frame);
  const path = cameraPath(ctx, start);
  const camera = path[Math.min(path.length - 1, Math.max(0, frame))] ?? state.camera;
  return { ...state, camera };
};
