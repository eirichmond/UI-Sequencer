import { describe, expect, it } from 'vitest';
import { maxCleanZoom, resolutionWarnings, wallpaperDensity } from './resolution';

describe('resolution checks', () => {
  it('works out the largest clean zoom', () => {
    // A Retina screenshot drawn at 2/3 of its pixel size has 1.5 pixels per desktop pixel.
    expect(maxCleanZoom(1.5, 1)).toBe(1.5);
    expect(maxCleanZoom(1.5, 2)).toBe(0.75);
    expect(wallpaperDensity(5120, 2880)).toBeCloseTo(2.667, 2);
  });

  it('warns only past the clean zoom', () => {
    expect(resolutionWarnings({ maxZoom: 1.4, outputWidth: 1920, screenshot: { density: 1.5 } })).toEqual([]);
    expect(resolutionWarnings({ maxZoom: 1.8, outputWidth: 1920, screenshot: { density: 1.5 } })[0]).toMatch(/sharp up to 150% zoom at 1080p/);
    expect(resolutionWarnings({ maxZoom: 1, outputWidth: 3840, screenshot: { density: 1.5 } })[0]).toMatch(/even at full view/);
    expect(resolutionWarnings({ maxZoom: 1.8, outputWidth: 3840, wallpaper: { density: 2.667 } })[0]).toMatch(/wallpaper is sharp up to 133%/);
  });
});
