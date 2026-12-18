import React, { useEffect, useMemo, useState } from 'react';
import { staticFile } from 'remotion';
import type { Project } from '../schema/project';
import { cameraPath, sceneContext } from '../engine/state';
import { resolveStarts } from '../lib/resolve';
import { resolutionWarnings, wallpaperDensity } from '../lib/resolution';
import { screenshotLayout } from '../registry/apps/screenshot/layout';
import { useEditor } from './store';

/** Natural size of an image, once it has loaded. */
export const useImageSize = (src: string) => {
  const [size, setSize] = useState<{ src: string; w: number; h: number } | null>(null);
  useEffect(() => {
    const img = new Image();
    img.onload = () => setSize({ src, w: img.naturalWidth, h: img.naturalHeight });
    img.src = src;
    return () => {
      img.onload = null;
    };
  }, [src]);
  return size?.src === src ? size : null;
};

/** Warns when the screenshot or wallpaper lacks the pixels for this sequence's zoom at the export resolution. */
export const ResolutionNotes: React.FC<{ project: Project; index: number }> = ({ project, index }) => {
  const library = useEditor((s) => s.library);
  const wallpaper = useImageSize(staticFile(project.wallpaper));
  const seq = project.sequences[index];
  const warnings = useMemo(() => {
    if (!seq) return [];
    const def = library[seq.appId];
    const ctx = sceneContext(seq, project.fps, def);
    const start = resolveStarts(project, library)[index];
    const maxZoom = Math.max(...cameraPath(ctx, start).map((c) => c.zoom));
    const simple = def && ctx.app?.modes.includes('simple');
    return resolutionWarnings({
      maxZoom,
      outputWidth: project.width,
      screenshot: simple ? { density: 1 / screenshotLayout(def).scale } : undefined,
      wallpaper: wallpaper ? { density: wallpaperDensity(wallpaper.w, wallpaper.h) } : undefined,
    });
  }, [project, index, seq, library, wallpaper]);
  if (warnings.length === 0) return null;
  return (
    <div className="space-y-1 rounded-md border border-amber-700/60 bg-amber-950/50 p-2 text-xs text-amber-200">
      {warnings.map((w) => (
        <p key={w}>{w}</p>
      ))}
    </div>
  );
};
