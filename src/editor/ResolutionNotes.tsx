import React, { useEffect, useMemo, useState } from 'react';
import { staticFile } from 'remotion';
import type { Project } from '../schema/project';
import { sequenceResolutionWarnings } from './exportChecks';
import { useEditor } from './store';

/** Natural size of an image, once it has loaded. */
export const useImageSize = (src: string) => {
  const [size, setSize] = useState<{
    src: string;
    w: number;
    h: number;
  } | null>(null);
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
  const warnings = useMemo(
    () => sequenceResolutionWarnings(project, index, library, wallpaper),
    [project, index, library, wallpaper],
  );
  if (warnings.length === 0) return null;
  return (
    <div className="space-y-1 rounded-md border border-amber-700/60 bg-amber-950/50 p-2 text-xs text-amber-200">
      {warnings.map((w) => (
        <p key={w}>{w}</p>
      ))}
    </div>
  );
};
