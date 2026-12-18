import { defineGesture } from '../../types';
import { cursorMoveSchema, type CursorMoveProps } from './schema';
import { applyCursorMove } from './apply';

export default defineGesture<CursorMoveProps>({
  id: 'cursor-move',
  label: 'Move cursor',
  schema: cursorMoveSchema,
  defaultProps: { x: 960, y: 540, anchorX: 0.5, anchorY: 0.5, easing: 'ease-in-out', arc: 0.12, cursorOnArrive: 'auto' },
  needsTarget: false,
  minDurationSec: () => 0.2,
  apply: applyCursorMove,
});
