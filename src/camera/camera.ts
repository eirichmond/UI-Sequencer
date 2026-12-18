import { spring } from 'remotion';
import { DESKTOP_HEIGHT as H, DESKTOP_WIDTH as W, type ZoomToMove } from '../schema/project';
import { ease, subProgress } from '../lib/easing';
import type { CameraState, Rect } from '../registry/types';

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;
export const FULL_VIEW: CameraState = { zoom: 1, centreX: W / 2, centreY: H / 2 };

/** The desktop area the camera shows, in desktop coordinates. */
export const frameRect = (c: CameraState): Rect => {
  const w = W / c.zoom;
  const h = H / c.zoom;
  return { x: c.centreX - w / 2, y: c.centreY - h / 2, w, h };
};

/** Keeps zoom in range and the frame inside the desktop, so the camera never
 *  shows beyond the wallpaper's edges. */
export const clampCamera = (c: CameraState): CameraState => {
  const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, c.zoom));
  const hw = W / zoom / 2;
  const hh = H / zoom / 2;
  return {
    zoom,
    centreX: Math.min(W - hw, Math.max(hw, c.centreX)),
    centreY: Math.min(H - hh, Math.max(hh, c.centreY)),
  };
};

/** CSS transform that puts the camera's centre in the middle of the frame. */
export const cameraTransform = (c: CameraState): string =>
  `translate(${W / 2}px, ${H / 2}px) scale(${c.zoom}) translate(${-c.centreX}px, ${-c.centreY}px)`;

/**
 * Where a zoom-to ends up. The anchor (with padding) is fitted into the frame,
 * so a requested zoom that would crop the anchor is reduced to fit.
 *  - centre: anchor centred
 *  - top: anchor's top edge on the upper third line, centred across
 *  - left: anchor's left edge (minus padding) at the frame's left, centred down
 *  - top-left: both
 */
export const zoomToCamera = (anchor: Rect, move: Pick<ZoomToMove, 'zoomPercent' | 'align' | 'paddingPx'>): CameraState => {
  const pad = move.paddingPx;
  const fit = Math.min(W / Math.max(1, anchor.w + 2 * pad), H / Math.max(1, anchor.h + 2 * pad));
  const zoom = Math.max(MIN_ZOOM, Math.min(move.zoomPercent / 100, fit, MAX_ZOOM));
  const fw = W / zoom;
  const fh = H / zoom;
  let cx = anchor.x + anchor.w / 2;
  let cy = anchor.y + anchor.h / 2;
  if (move.align === 'top' || move.align === 'top-left') cy = anchor.y + fh / 2 - fh / 3;
  if (move.align === 'left' || move.align === 'top-left') cx = anchor.x - pad + fw / 2;
  return clampCamera({ zoom, centreX: cx, centreY: cy });
};

/** Blend two cameras. Zoom changes geometrically so it feels even, centre linearly. */
export const mixCamera = (a: CameraState, b: CameraState, t: number): CameraState => ({
  zoom: a.zoom * Math.pow(b.zoom / a.zoom, t),
  centreX: a.centreX + (b.centreX - a.centreX) * t,
  centreY: a.centreY + (b.centreY - a.centreY) * t,
});

export type CameraEasing = 'ease-in-out' | 'ease-out' | 'spring';
export type CameraTiming = 'start' | 'spread' | 'end';

/** The part of an action a move happens in. */
const WINDOWS: Record<CameraTiming, [number, number]> = { start: [0, 0.5], spread: [0, 1], end: [0.5, 1] };

/** 0..1 eased progress of a camera move at `progress` through its action. */
export const moveProgress = (
  progress: number,
  timing: CameraTiming,
  easing: CameraEasing,
  actionFrames: number,
  fps: number,
): number => {
  const [from, to] = WINDOWS[timing];
  const t = subProgress(progress, from, to);
  if (easing !== 'spring') return ease(easing, t);
  const windowFrames = Math.max(1, Math.round((to - from) * actionFrames));
  // Remotion's spring is a pure function of the frame number.
  return t >= 1 ? 1 : spring({ frame: t * windowFrames, fps, durationInFrames: windowFrames, config: { damping: 200 } });
};
