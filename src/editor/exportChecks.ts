import type { Project } from '../schema/project';
import type { ExportScope } from '../lib/export';
import { clipFileName, combinedFileName } from '../lib/export';
import type { ScreenshotLibrary } from '../registry/apps/screenshot/schema';
import { screenshotLayout } from '../registry/apps/screenshot/layout';
import { cameraPath, sceneContext } from '../engine/state';
import { buildTimeline } from '../engine/timeline';
import { resolveStarts } from '../lib/resolve';
import { resolutionWarnings, wallpaperDensity } from '../lib/resolution';

type Size = { w: number; h: number };

/** The sequences an export will render, by index. Combined renders them all. */
export const exportIndexes = (project: Project, scope: ExportScope, selectedId: string | null): number[] => {
  if (scope !== 'selected') return project.sequences.map((_, i) => i);
  const i = project.sequences.findIndex((s) => s.id === selectedId);
  return i >= 0 ? [i] : [];
};

/** The files an export will write, so the dialog can list them before it starts. */
export const plannedFiles = (project: Project, scope: ExportScope, selectedId: string | null): string[] =>
  scope === 'combined'
    ? [combinedFileName(project.name)]
    : exportIndexes(project, scope, selectedId).map((i) => clipFileName(i, project.sequences[i].name));

/** Soft-image warnings for one sequence at the project's output resolution. */
export const sequenceResolutionWarnings = (
  project: Project,
  index: number,
  library: ScreenshotLibrary,
  wallpaper: Size | null,
): string[] => {
  const seq = project.sequences[index];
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
};

export type ExportWarning = { sequence: string; message: string };

/** Everything worth knowing before an export: soft images and squashed or broken actions. */
export const exportWarnings = (
  project: Project,
  indexes: number[],
  library: ScreenshotLibrary,
  wallpaper: Size | null,
): ExportWarning[] =>
  indexes.flatMap((i) => {
    const seq = project.sequences[i];
    const label = `${String(i + 1).padStart(2, '0')} ${seq.name}`;
    const timing = buildTimeline(seq, project.fps).warnings.map((w) =>
      w.kind === 'too-short'
        ? `Its actions need ${w.minSec.toFixed(1)}s but it's ${w.durationSec}s long, so they'll be squashed.`
        : w.kind === 'unknown-gesture'
          ? `An action uses an unknown gesture "${w.gestureId}" and will be skipped.`
          : w.message,
    );
    return [...sequenceResolutionWarnings(project, i, library, wallpaper), ...timing].map((message) => ({
      sequence: label,
      message,
    }));
  });
