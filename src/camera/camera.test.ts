import { describe, expect, it } from 'vitest';
import { clampCamera, frameRect, mixCamera, moveProgress, zoomToCamera } from './camera';
import { followStep } from './path';

describe('clampCamera', () => {
  it('keeps the frame inside the desktop at every zoom', () => {
    for (const zoom of [1, 1.5, 2, 3, 4]) {
      for (const [cx, cy] of [
        [0, 0],
        [1920, 1080],
        [-500, 2000],
        [960, 540],
      ]) {
        const r = frameRect(clampCamera({ zoom, centreX: cx, centreY: cy }));
        expect(r.x).toBeGreaterThanOrEqual(-1e-9);
        expect(r.y).toBeGreaterThanOrEqual(-1e-9);
        expect(r.x + r.w).toBeLessThanOrEqual(1920 + 1e-9);
        expect(r.y + r.h).toBeLessThanOrEqual(1080 + 1e-9);
      }
    }
  });
  it('limits zoom to 100%..400%', () => {
    expect(clampCamera({ zoom: 0.5, centreX: 0, centreY: 0 }).zoom).toBe(1);
    expect(clampCamera({ zoom: 9, centreX: 0, centreY: 0 }).zoom).toBe(4);
  });
});

describe('zoomToCamera', () => {
  const input = { x: 700, y: 400, w: 400, h: 60 };
  it('centres the anchor at the requested zoom', () => {
    expect(zoomToCamera(input, { zoomPercent: 200, align: 'centre', paddingPx: 0 })).toEqual({ zoom: 2, centreX: 900, centreY: 430 });
  });
  it('puts the top of the anchor on the upper third with align top', () => {
    const c = zoomToCamera(input, { zoomPercent: 200, align: 'top', paddingPx: 0 });
    const r = frameRect(c);
    expect(input.y - r.y).toBeCloseTo(r.h / 3, 6);
  });
  it('reduces the zoom so the anchor and padding still fit', () => {
    const wide = { x: 100, y: 400, w: 1200, h: 60 };
    const c = zoomToCamera(wide, { zoomPercent: 400, align: 'centre', paddingPx: 60 });
    expect(c.zoom).toBeCloseTo(1920 / 1320, 6);
  });
  it('clamps at the desktop edges', () => {
    const corner = { x: 1850, y: 1040, w: 40, h: 20 };
    const r = frameRect(zoomToCamera(corner, { zoomPercent: 300, align: 'centre', paddingPx: 0 }));
    expect(r.x + r.w).toBeCloseTo(1920, 6);
    expect(r.y + r.h).toBeCloseTo(1080, 6);
  });
});

describe('camera easing', () => {
  it('mixes zoom geometrically and hits both ends exactly', () => {
    const a = { zoom: 1, centreX: 960, centreY: 540 };
    const b = { zoom: 4, centreX: 500, centreY: 300 };
    expect(mixCamera(a, b, 0)).toEqual(a);
    expect(mixCamera(a, b, 1)).toEqual(b);
    expect(mixCamera(a, b, 0.5).zoom).toBeCloseTo(2, 9);
  });
  it('runs a move only in its timing window', () => {
    expect(moveProgress(0.5, 'start', 'ease-in-out', 30, 30)).toBe(1);
    expect(moveProgress(0.5, 'end', 'ease-in-out', 30, 30)).toBe(0);
    expect(moveProgress(1, 'spread', 'spring', 30, 30)).toBe(1);
    expect(moveProgress(0, 'spread', 'spring', 30, 30)).toBe(0);
  });
});

describe('followStep', () => {
  const move = { mode: 'follow' as const, follow: 'caret' as const, deadZone: 0.5, smoothing: 0, lookAhead: false };
  const cam = { zoom: 2, centreX: 960, centreY: 540 };
  it('does not move while the subject is inside the dead zone', () => {
    expect(followStep(cam, { x: 1000, y: 560, caret: true }, move, 2, 30)).toEqual(cam);
  });
  it('pans just enough to keep the subject at the dead zone edge', () => {
    // Frame is 960 wide at 200%; dead zone half-width is 240.
    const next = followStep(cam, { x: 1400, y: 540, caret: true }, move, 2, 30);
    expect(next.centreX).toBeCloseTo(1160, 6);
  });
  it('smoothing makes it catch up over several frames instead of jumping', () => {
    const lazy = followStep(cam, { x: 1400, y: 540, caret: true }, { ...move, smoothing: 0.8 }, 2, 30);
    expect(lazy.centreX).toBeGreaterThan(960);
    expect(lazy.centreX).toBeLessThan(1160);
  });
});
