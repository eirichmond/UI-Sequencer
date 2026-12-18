import type { Sequence } from '../schema/project';

/** Seconds to frames. Always round the same way so the editor, Player and
 *  renderer agree on every boundary. */
export const secToFrames = (sec: number, fps: number): number => Math.max(0, Math.round(sec * fps));

export type SequenceFrames = {
  /** Frames held still before the first action. */
  inFrames: number;
  /** Frames of the action part. */
  actionFrames: number;
  /** Frames held still after the last action. */
  outFrames: number;
  /** Total clip length: in + action + out. Never less than 1. */
  total: number;
};

export const sequenceFrames = (seq: Pick<Sequence, 'durationSec' | 'handles'>, fps: number): SequenceFrames => {
  const inFrames = secToFrames(seq.handles.inSec, fps);
  const actionFrames = Math.max(1, secToFrames(seq.durationSec, fps));
  const outFrames = secToFrames(seq.handles.outSec, fps);
  return { inFrames, actionFrames, outFrames, total: inFrames + actionFrames + outFrames };
};

/** Length of All sequences: every clip back to back. */
export const allSequencesFrames = (items: { sequence: Pick<Sequence, 'durationSec' | 'handles'>; scene: { fps: number } }[]) =>
  Math.max(1, items.reduce((sum, item) => sum + sequenceFrames(item.sequence, item.scene.fps).total, 0));
