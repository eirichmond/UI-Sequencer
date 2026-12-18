import { describe, expect, it } from 'vitest';
import { freeName, moveRect, rectFromPoints, resizeRect, toHex } from './geometry';
import { guessPixelRatio, pngDpi } from './png';

const bounds = { w: 1000, h: 500 };

describe('hotspot geometry', () => {
  it('draws a rect from any two corners, inside the image', () => {
    expect(rectFromPoints({ x: 300, y: 200 }, { x: 100, y: 50 }, bounds)).toEqual({ x: 100, y: 50, w: 200, h: 150 });
    expect(rectFromPoints({ x: -20, y: 480 }, { x: 50, y: 600 }, bounds)).toEqual({ x: 0, y: 480, w: 50, h: 20 });
  });
  it('moves and resizes without leaving the image or flipping', () => {
    const r = { x: 900, y: 400, w: 80, h: 60 };
    expect(moveRect(r, 100, 100, bounds)).toEqual({ x: 920, y: 440, w: 80, h: 60 });
    expect(resizeRect(r, 'se', 500, 500, bounds)).toEqual({ x: 900, y: 400, w: 100, h: 100 });
    expect(resizeRect(r, 'w', 200, 0, bounds)).toEqual({ x: 976, y: 400, w: 4, h: 60 });
    expect(resizeRect(r, 'n', 0, -10, bounds)).toEqual({ x: 900, y: 390, w: 80, h: 70 });
  });
  it('names and colours', () => {
    expect(freeName('button', ['button1', 'button3'])).toBe('button2');
    expect(toHex(255, 8, 0)).toBe('#ff0800');
  });
});

describe('pixel ratio detection', () => {
  const png = (dpi: number | null) => {
    const chunks: number[] = [137, 80, 78, 71, 13, 10, 26, 10];
    const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
    chunks.push(...u32(13), ...[73, 72, 68, 82], ...new Array(13).fill(0), ...u32(0));
    if (dpi) chunks.push(...u32(9), ...[112, 72, 89, 115], ...u32(Math.round(dpi / 0.0254)), ...u32(Math.round(dpi / 0.0254)), 1, ...u32(0));
    chunks.push(...u32(0), ...[73, 68, 65, 84], ...u32(0));
    return new Uint8Array(chunks);
  };
  it('reads Retina screenshots from their PNG density', () => {
    expect(pngDpi(png(144))).toBeCloseTo(144, 0);
    expect(guessPixelRatio(png(144), 1200)).toEqual({ ratio: 2, source: 'png-dpi' });
    expect(guessPixelRatio(png(72), 3000)).toEqual({ ratio: 1, source: 'png-dpi' });
  });
  it('falls back to the width', () => {
    expect(guessPixelRatio(png(null), 2880)).toEqual({ ratio: 2, source: 'width' });
    expect(guessPixelRatio(new Uint8Array([1, 2, 3]), 1440)).toEqual({ ratio: 1, source: 'width' });
  });
});
