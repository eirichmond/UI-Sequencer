import type { CaretState, TargetRect } from '../registry/types';
import { textBoxView } from './layout';

/** The caret at `index` (default: end) of `text` inside a text-input target. */
export const caretFor = (target: TargetRect, text: string, since: number, index = text.length): CaretState | undefined => {
  if (!target.textStyle) return undefined;
  const v = textBoxView(text, target.textStyle, target, index);
  return { x: target.x + v.caret.x, y: target.y + v.caret.y, height: v.caret.height, target: target.name, since };
};
