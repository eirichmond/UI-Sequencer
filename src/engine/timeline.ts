import type { Action, Sequence } from '../schema/project';
import { sequenceFrames, type SequenceFrames } from '../lib/timing';
import { gestureRegistry } from '../registry/gestures';
import type { GestureModule } from '../registry/types';
import { allocateFrames } from './allocate';

export type TimedAction = {
  action: Action;
  gesture: GestureModule | undefined;
  /** Parsed props (defaults filled in), or the gesture's defaults if invalid. */
  props: Record<string, unknown>;
  /** First frame of this action, in clip frames (handles included). */
  start: number;
  /** Length in frames. */
  frames: number;
};

export type TimingWarning =
  | { kind: 'too-short'; minSec: number; durationSec: number }
  | { kind: 'unknown-gesture'; actionId: string; gestureId: string }
  | { kind: 'invalid-props'; actionId: string; message: string };

export type Timeline = SequenceFrames & {
  actions: TimedAction[];
  warnings: TimingWarning[];
};

/** The seed for an action's random(): stable across renders and edits elsewhere. */
export const actionSeed = (sequenceId: string, actionId: string) => `${sequenceId}:${actionId}`;

/** Fills in defaults and validates an action's props against its gesture. */
export const gestureProps = (gesture: GestureModule, action: Action) => {
  const parsed = gesture.schema.safeParse({ ...(gesture.defaultProps as object), ...action.props });
  return parsed.success
    ? { ok: true as const, props: parsed.data as Record<string, unknown> }
    : { ok: false as const, props: gesture.defaultProps as Record<string, unknown>, message: parsed.error.issues[0]?.message ?? 'Invalid' };
};

/** Pure: where every action starts and ends, plus any timing warnings. */
export const buildTimeline = (sequence: Sequence, fps: number): Timeline => {
  const f = sequenceFrames(sequence, fps);
  const warnings: TimingWarning[] = [];

  const prepared = sequence.actions.map((action) => {
    const gesture = gestureRegistry[action.gestureId];
    if (!gesture) {
      warnings.push({ kind: 'unknown-gesture', actionId: action.id, gestureId: action.gestureId });
      return { action, gesture, props: {}, minFrames: 0 };
    }
    const r = gestureProps(gesture, action);
    if (!r.ok) warnings.push({ kind: 'invalid-props', actionId: action.id, message: r.message });
    const minSec = gesture.minDurationSec?.(r.props as never, actionSeed(sequence.id, action.id)) ?? 0;
    return { action, gesture, props: r.props, minFrames: Math.ceil(minSec * fps - 1e-9) };
  });

  const alloc = allocateFrames(
    prepared.map((p) => p.action.weight),
    prepared.map((p) => p.minFrames),
    f.actionFrames,
  );
  if (!alloc.fits) {
    warnings.push({
      kind: 'too-short',
      minSec: Math.ceil((alloc.minTotal / fps) * 10) / 10,
      durationSec: sequence.durationSec,
    });
  }

  let cursor = f.inFrames;
  const actions = prepared.map((p, i) => {
    const t: TimedAction = { action: p.action, gesture: p.gesture, props: p.props, start: cursor, frames: alloc.frames[i] };
    cursor += alloc.frames[i];
    return t;
  });
  return { ...f, actions, warnings };
};
