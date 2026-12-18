import { renderMedia, selectComposition } from '@remotion/renderer';
import fs from 'node:fs/promises';
import path from 'node:path';
import { DESKTOP_WIDTH } from '../src/schema/project';
import { sequenceRenderProps } from '../src/lib/resolve';
import { COMP_ALL, COMP_SEQUENCE } from '../src/lib/compositions';
import { clipFileName, combinedFileName, slugify, type ExportEvent, type ExportRequest } from '../src/lib/export';
import { getBundle } from './bundle';
import { LIBRARY_DIR, loadLibrary } from './library';
import { SCREENSHOT_APPS_DIR, type ScreenshotLibrary } from '../src/registry/apps/screenshot/schema';

/** Optional override for the Chrome Headless Shell binary. Normally unset:
 *  Remotion downloads its own browser on first run. */
export const BROWSER_EXECUTABLE = process.env.REMOTION_BROWSER_EXECUTABLE || null;

export const ROOT = path.resolve(import.meta.dirname, '..');
export const OUT_DIR = path.join(ROOT, 'out');

/** The Remotion bundle, with the current Simple app screenshots copied into
 *  its static folder (they live outside public/, so aren't bundled). */
export const getRenderBundle = async (onBundling?: () => void): Promise<string> => {
  const serveUrl = await getBundle(onBundling);
  await fs.cp(LIBRARY_DIR, path.join(serveUrl, 'public', SCREENSHOT_APPS_DIR), { recursive: true, force: true });
  return serveUrl;
};

type Clip = { index: number; file: string; compositionId: string; inputProps: Record<string, unknown> };

/** Works out which files an export produces. Pure, so it can be tested. */
export const planExport = (req: ExportRequest, library: ScreenshotLibrary = {}): Clip[] => {
  const { project } = req;
  if (req.scope === 'combined') {
    return [
      {
        index: 0,
        file: combinedFileName(project.name),
        compositionId: COMP_ALL,
        inputProps: { items: project.sequences.map((_, i) => sequenceRenderProps(project, i, library)) },
      },
    ];
  }
  const indexes =
    req.scope === 'selected'
      ? [project.sequences.findIndex((s) => s.id === req.sequenceId)].filter((i) => i >= 0)
      : project.sequences.map((_, i) => i);
  if (indexes.length === 0) throw new Error('No sequence to export');
  return indexes.map((i) => ({
    index: i,
    file: clipFileName(i, project.sequences[i].name),
    compositionId: COMP_SEQUENCE,
    inputProps: sequenceRenderProps(project, i, library),
  }));
};

export const runExport = async (req: ExportRequest, emit: (e: ExportEvent) => void): Promise<void> => {
  const library = await loadLibrary();
  const clips = planExport(req, library);
  const outDir = path.join(OUT_DIR, slugify(req.project.name));
  await fs.mkdir(outDir, { recursive: true });
  emit({ type: 'queued', clips: clips.map(({ index, file }) => ({ index, file })) });

  const serveUrl = await getRenderBundle(() => emit({ type: 'bundling' }));
  // Compositions are laid out at 1920 wide; 4K is a 2x device scale.
  const scale = req.project.width / DESKTOP_WIDTH;

  for (const clip of clips) {
    emit({ type: 'clip-start', index: clip.index, file: clip.file });
    const composition = await selectComposition({
      serveUrl,
      id: clip.compositionId,
      inputProps: clip.inputProps,
      browserExecutable: BROWSER_EXECUTABLE,
    });
    const outputLocation = path.join(outDir, clip.file);
    let last = -1;
    await renderMedia({
      composition,
      serveUrl,
      codec: 'h264',
      inputProps: clip.inputProps,
      outputLocation,
      scale,
      imageFormat: 'png',
      crf: 16,
      pixelFormat: 'yuv420p',
      overwrite: true,
      browserExecutable: BROWSER_EXECUTABLE,
      onProgress: ({ progress }) => {
        const p = Math.round(progress * 100);
        if (p !== last) {
          last = p;
          emit({ type: 'progress', index: clip.index, progress });
        }
      },
    });
    emit({ type: 'clip-done', index: clip.index, file: clip.file, path: outputLocation });
  }
  emit({ type: 'done', outDir });
};
