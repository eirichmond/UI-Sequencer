import { DESKTOP_HEIGHT, DESKTOP_WIDTH } from '../schema/project';

/**
 * Resolution checks. "Density" is source image pixels per desktop pixel. An
 * image stays sharp while every output pixel has at least one source pixel:
 * density >= zoom x output scale (1 for 1080p, 2 for 4K).
 */
export const maxCleanZoom = (density: number, outputScale: number) => density / outputScale;

/** Wallpapers are drawn to cover the desktop. */
export const wallpaperDensity = (w: number, h: number) => Math.min(w / DESKTOP_WIDTH, h / DESKTOP_HEIGHT);

const pct = (z: number) => `${Math.round(z * 100)}%`;
const TOLERANCE = 1.03;

export type ResolutionInput = {
  /** Highest camera zoom in the sequence (1 = full desktop). */
  maxZoom: number;
  /** Output width in pixels (1920 or 3840). */
  outputWidth: number;
  screenshot?: { density: number };
  wallpaper?: { density: number };
};

export const resolutionWarnings = ({ maxZoom, outputWidth, screenshot, wallpaper }: ResolutionInput): string[] => {
  const scale = outputWidth / DESKTOP_WIDTH;
  const res = scale > 1 ? '4K' : '1080p';
  const out: string[] = [];
  if (screenshot) {
    const clean = maxCleanZoom(screenshot.density, scale);
    if (maxZoom > clean * TOLERANCE)
      out.push(
        clean < 1
          ? `The screenshot doesn't have enough pixels for ${res} even at full view (sharp up to ${pct(clean)}), and this sequence zooms to ${pct(maxZoom)}. It will look soft. Use a larger or Retina screenshot, or export at 1080p.`
          : `The screenshot is sharp up to ${pct(clean)} zoom at ${res}, but this sequence zooms to ${pct(maxZoom)}, so it will look soft. Use a larger or Retina screenshot, or zoom less.`,
      );
  }
  if (wallpaper) {
    const clean = maxCleanZoom(wallpaper.density, scale);
    if (maxZoom > clean * TOLERANCE)
      out.push(`The wallpaper is sharp up to ${pct(clean)} zoom at ${res}; this sequence zooms to ${pct(maxZoom)}, so any wallpaper in view may look soft.`);
  }
  return out;
};
