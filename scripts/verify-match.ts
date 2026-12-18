/**
 * Proves the preview and the export match.
 *
 *   npm run verify:match [-- projects/demo.json [sequenceIndex]]
 *
 * For a few frames of one sequence it compares:
 *   A. the @remotion/player preview (compare.html, screenshotted in Chrome)
 *   B. the renderer's lossless PNG of the same frame (renderStill)
 *   C. the frame decoded from the exported H.264 MP4
 * A vs B should be identical or within a pixel or two of antialiasing.
 * B vs C differs only by H.264 compression, so it is reported as PSNR.
 * Needs no servers running: it starts Vite itself.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';
import { ensureBrowser, renderStill, selectComposition } from '@remotion/renderer';
import { projectSchema } from '../src/schema/project';
import { sequenceRenderProps } from '../src/lib/resolve';
import { sequenceFrames } from '../src/lib/timing';
import { COMP_SEQUENCE } from '../src/lib/compositions';
import { BROWSER_EXECUTABLE, getRenderBundle, OUT_DIR, ROOT, runExport } from '../server/render';
import { loadLibrary } from '../server/library';

const projectFile = process.argv[2] ?? 'projects/demo.json';
const seqIndex = Number(process.argv[3] ?? 0);
const WORK = path.join(OUT_DIR, '_verify');

type Diff = { maxDiff: number; meanDiff: number; pctOver8: number; psnr: number };

const readRgb = async (file: string) =>
  sharp(file).removeAlpha().resize(1920, 1080, { fit: 'fill' }).raw().toBuffer();

const diff = async (a: string, b: string): Promise<Diff> => {
  const [x, y] = await Promise.all([readRgb(a), readRgb(b)]);
  let max = 0;
  let sum = 0;
  let sq = 0;
  let over = 0;
  for (let i = 0; i < x.length; i++) {
    const d = Math.abs(x[i] - y[i]);
    if (d > max) max = d;
    sum += d;
    sq += d * d;
    if (d > 8) over++;
  }
  const mse = sq / x.length;
  return {
    maxDiff: max,
    meanDiff: sum / x.length,
    pctOver8: (over / x.length) * 100,
    psnr: mse === 0 ? Infinity : 10 * Math.log10((255 * 255) / mse),
  };
};

const main = async () => {
  const project = projectSchema.parse(JSON.parse(await fs.readFile(path.resolve(ROOT, projectFile), 'utf8')));
  // Compare at 1080p: the Player shows desktop coordinates 1:1.
  const p1080 = { ...project, width: 1920, height: 1080 };
  const seq = p1080.sequences[seqIndex];
  const f = sequenceFrames(seq, p1080.fps);
  const frames = [...new Set([0, f.inFrames, Math.floor(f.inFrames + f.actionFrames / 2), f.total - 1])];
  await fs.mkdir(WORK, { recursive: true });

  console.log(`Sequence ${seqIndex + 1} "${seq.name}": ${f.total} frames, checking frames ${frames.join(', ')}`);

  // C. Export the clip through exactly the same path the editor uses.
  let mp4 = '';
  await runExport({ project: p1080, scope: 'selected', sequenceId: seq.id }, (e) => {
    if (e.type === 'clip-done') mp4 = e.path;
    if (e.type === 'error') throw new Error(e.message);
  });
  console.log(`Exported ${path.relative(ROOT, mp4)}`);

  // B. Lossless renderer stills.
  const serveUrl = await getRenderBundle();
  const library = await loadLibrary();
  const inputProps = sequenceRenderProps(p1080, seqIndex, library);
  const composition = await selectComposition({ serveUrl, id: COMP_SEQUENCE, inputProps, browserExecutable: BROWSER_EXECUTABLE });

  // A. Player screenshots via compare.html.
  const vite = await createServer({ root: ROOT, server: { port: 0 }, logLevel: 'error' });
  await vite.listen();
  const port = (vite.httpServer!.address() as { port: number }).port;
  const browser = await puppeteer.launch({
    executablePath: (await ensureBrowser({ browserExecutable: BROWSER_EXECUTABLE })).type === 'no-browser'
      ? undefined
      : ((await ensureBrowser({ browserExecutable: BROWSER_EXECUTABLE })) as { path: string }).path,
    headless: true,
    // Same text rendering flags the Remotion renderer uses.
    args: ['--no-sandbox', '--hide-scrollbars', '--force-color-profile=srgb', '--font-render-hinting=none'],
  });

  let worstPlayer = 0;
  let worstPsnr = Infinity;
  try {
    for (const frame of frames) {
      const still = path.join(WORK, `renderer-${frame}.png`);
      await renderStill({ composition, serveUrl, inputProps, frame, output: still, imageFormat: 'png', overwrite: true, browserExecutable: BROWSER_EXECUTABLE });

      const page = await browser.newPage();
      await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
      await page.evaluateOnNewDocument(
        (p, lib) => {
          Object.assign(window, { __project: p, __library: lib });
        },
        p1080,
        library,
      );
      await page.goto(`http://localhost:${port}/compare.html?seq=${seqIndex}&frame=${frame}`);
      await page.waitForFunction('window.__frameReady === true', { timeout: 30000 });
      const player = path.join(WORK, `player-${frame}.png`);
      await page.screenshot({ path: player as `${string}.png`, clip: { x: 0, y: 0, width: 1920, height: 1080 } });
      await page.close();

      const video = path.join(WORK, `mp4-${frame}.png`);
      execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', mp4, '-vf', `select=eq(n\\,${frame})`, '-frames:v', '1', video]);

      const ab = await diff(player, still);
      const bc = await diff(still, video);
      worstPlayer = Math.max(worstPlayer, ab.pctOver8);
      worstPsnr = Math.min(worstPsnr, bc.psnr);
      console.log(
        `frame ${String(frame).padStart(4)}  preview vs renderer: max ${ab.maxDiff}, mean ${ab.meanDiff.toFixed(3)}, ` +
          `${ab.pctOver8.toFixed(3)}% px differ >8  |  renderer vs MP4: PSNR ${bc.psnr.toFixed(1)} dB`,
      );
    }
  } finally {
    await browser.close();
    await vite.close();
  }

  const pass = worstPlayer < 0.1 && worstPsnr > 38;
  console.log(pass ? '\nPASS: preview and export match.' : '\nFAIL: preview and export differ, see out/_verify/');
  process.exit(pass ? 0 : 1);
};

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
