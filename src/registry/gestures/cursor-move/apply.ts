import { ease } from '../../../lib/easing';
import type { CursorKind, GestureContext, SceneState, TargetKind } from '../../types';
import type { CursorMoveProps } from './schema';

export const cursorKindFor = (kind: TargetKind | undefined): CursorKind =>
  kind === 'button' ? 'pointer' : kind === 'text-input' ? 'text' : 'arrow';

/** End point of the move: a point inside the target, or the props' x/y. */
export const cursorMoveEnd = (props: CursorMoveProps, target?: GestureContext<CursorMoveProps>['target']) =>
  target
    ? { x: target.x + target.w * props.anchorX, y: target.y + target.h * props.anchorY }
    : { x: props.x, y: props.y };

/** Point on a quadratic bezier from a to b that bows by `arc` x distance. */
export const arcPoint = (a: { x: number; y: number }, b: { x: number; y: number }, arc: number, t: number) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  // Perpendicular, always bowing upwards on screen so moves feel consistent.
  let nx = -dy;
  let ny = dx;
  if (ny > 0) {
    nx = -nx;
    ny = -ny;
  }
  const len = Math.hypot(nx, ny) || 1;
  const dist = Math.hypot(dx, dy);
  const cx = (a.x + b.x) / 2 + (nx / len) * dist * arc;
  const cy = (a.y + b.y) / 2 + (ny / len) * dist * arc;
  const u = 1 - t;
  return { x: u * u * a.x + 2 * u * t * cx + t * t * b.x, y: u * u * a.y + 2 * u * t * cy + t * t * b.y };
};

export const applyCursorMove = ({ progress, props, target, prev }: GestureContext<CursorMoveProps>): SceneState => {
  const from = { x: prev.cursor.x, y: prev.cursor.y };
  const to = cursorMoveEnd(props, target);
  const p = arcPoint(from, to, props.arc, ease(props.easing, progress));
  const arrivedKind = props.cursorOnArrive === 'auto' ? cursorKindFor(target?.kind) : props.cursorOnArrive;
  return {
    ...prev,
    cursor: {
      ...prev.cursor,
      x: p.x,
      y: p.y,
      visible: true,
      // Arrow while travelling, the target's cursor once there.
      kind: progress >= 1 ? arrivedKind : progress > 0 ? 'arrow' : prev.cursor.kind,
    },
  };
};
