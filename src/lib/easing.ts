import { Easing } from 'remotion';

export type EasingName = 'linear' | 'ease-in-out' | 'ease-out' | 'ease-in';

const FNS: Record<EasingName, (t: number) => number> = {
  linear: (t) => t,
  'ease-in-out': Easing.bezier(0.45, 0, 0.25, 1),
  'ease-out': Easing.bezier(0.15, 0.6, 0.3, 1),
  'ease-in': Easing.bezier(0.5, 0, 0.9, 0.5),
};

export const ease = (name: EasingName, t: number): number => FNS[name](Math.min(1, Math.max(0, t)));

/** Maps progress into a sub-range [from, to] of an action, clamped to 0..1. */
export const subProgress = (progress: number, from: number, to: number): number =>
  to <= from ? (progress >= to ? 1 : 0) : Math.min(1, Math.max(0, (progress - from) / (to - from)));
