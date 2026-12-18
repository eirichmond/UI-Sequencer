import type { ShotRect } from '../../registry/apps/screenshot/schema';

export type Handle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';
export const HANDLES: Handle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
export type Bounds = { w: number; h: number };

const MIN = 4;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round = (r: ShotRect): ShotRect => ({ x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) });

/** The rect between two corner points, clamped to the image. */
export const rectFromPoints = (a: { x: number; y: number }, b: { x: number; y: number }, bounds: Bounds): ShotRect => {
  const x1 = clamp(Math.min(a.x, b.x), 0, bounds.w);
  const y1 = clamp(Math.min(a.y, b.y), 0, bounds.h);
  const x2 = clamp(Math.max(a.x, b.x), 0, bounds.w);
  const y2 = clamp(Math.max(a.y, b.y), 0, bounds.h);
  return round({ x: x1, y: y1, w: x2 - x1, h: y2 - y1 });
};

/** Moves a rect, keeping it inside the image. */
export const moveRect = (r: ShotRect, dx: number, dy: number, bounds: Bounds): ShotRect =>
  round({ ...r, x: clamp(r.x + dx, 0, bounds.w - r.w), y: clamp(r.y + dy, 0, bounds.h - r.h) });

/** Drags one edge or corner. The opposite edge stays put; never smaller than 4px. */
export const resizeRect = (r: ShotRect, handle: Handle, dx: number, dy: number, bounds: Bounds): ShotRect => {
  let left = r.x;
  let top = r.y;
  let right = r.x + r.w;
  let bottom = r.y + r.h;
  if (handle.includes('w')) left = clamp(left + dx, 0, right - MIN);
  if (handle.includes('e')) right = clamp(right + dx, left + MIN, bounds.w);
  if (handle.includes('n')) top = clamp(top + dy, 0, bottom - MIN);
  if (handle.includes('s')) bottom = clamp(bottom + dy, top + MIN, bounds.h);
  return round({ x: left, y: top, w: right - left, h: bottom - top });
};

/** A free name like "button2" for a new hotspot. */
export const freeName = (base: string, taken: string[]): string => {
  for (let i = 1; ; i++) if (!taken.includes(`${base}${i}`)) return `${base}${i}`;
};

export const toHex = (r: number, g: number, b: number) =>
  `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
