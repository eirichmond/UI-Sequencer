import { WINDOW_TITLE_BAR } from '../../scene/ui';
import type { AppLayout, Rect } from '../types';

/** Converts a desktop rect to coordinates inside the window's content area. */
export const toLocal = (layout: AppLayout, r: Rect): React.CSSProperties => ({
  position: 'absolute',
  left: r.x - layout.window.x,
  top: r.y - layout.window.y - WINDOW_TITLE_BAR,
  width: r.w,
  height: r.h,
});

/** The content area of a window (below the title bar), in desktop coordinates. */
export const contentRect = (window: Rect): Rect => ({
  x: window.x,
  y: window.y + WINDOW_TITLE_BAR,
  w: window.w,
  h: window.h - WINDOW_TITLE_BAR,
});
