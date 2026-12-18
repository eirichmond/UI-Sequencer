import type { GestureModule } from '../types';
import cursorMove from './cursor-move';
import click from './click';
import typeText from './type-text';
import chatMessage from './chat-message';
import camera from './camera';
import scroll from './scroll';

/**
 * Every gesture, in the order they appear in the editor. To add one: copy a
 * gesture folder, edit it, and add one line here. Nothing else lists gestures.
 */
export const gestureList: GestureModule[] = [
  cursorMove,
  click,
  typeText,
  chatMessage,
  scroll,
  camera,
];

export const gestureRegistry: Record<string, GestureModule> = Object.fromEntries(gestureList.map((g) => [g.id, g]));
