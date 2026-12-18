import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { SCREENSHOT_APPS_DIR, screenshotAppSchema, type ScreenshotAppDef, type ScreenshotLibrary } from '../src/registry/apps/screenshot/schema';

export const ROOT = path.resolve(import.meta.dirname, '..');
export const LIBRARY_DIR = path.join(ROOT, SCREENSHOT_APPS_DIR);

const EXT: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };

/** Reads every valid Simple app. Broken ones are skipped with a warning. */
export const loadLibrary = async (): Promise<ScreenshotLibrary> => {
  const out: ScreenshotLibrary = {};
  const dirs = await fs.readdir(LIBRARY_DIR, { withFileTypes: true }).catch(() => []);
  for (const d of dirs) {
    if (!d.isDirectory()) continue;
    const file = path.join(LIBRARY_DIR, d.name, 'app.json');
    try {
      const parsed = screenshotAppSchema.safeParse(JSON.parse(await fs.readFile(file, 'utf8')));
      if (parsed.success && parsed.data.id === d.name) out[d.name] = parsed.data;
      else console.warn(`Skipping ${file}: ${parsed.success ? 'id does not match folder name' : parsed.error.issues[0]?.message}`);
    } catch {
      // No app.json: not an app folder.
    }
  }
  return out;
};

export class LibraryError extends Error {}

/**
 * Saves a Simple app. `images` holds new screenshots by style as data URLs;
 * styles not in it keep their current file. Files are named by content hash
 * so a changed screenshot never shows a cached old one.
 */
export const saveScreenshotApp = async (raw: unknown, images: Record<string, string>): Promise<ScreenshotAppDef> => {
  const parsed = screenshotAppSchema.safeParse(raw);
  if (!parsed.success) throw new LibraryError(parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '));
  const def = structuredClone(parsed.data);
  const dir = path.join(LIBRARY_DIR, def.id);
  await fs.mkdir(dir, { recursive: true });

  for (const im of def.images) {
    const data = images[im.style];
    if (data) {
      const m = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(data);
      if (!m) throw new LibraryError(`Screenshot for "${im.style}" must be a PNG, JPEG or WebP`);
      const buf = Buffer.from(m[2], 'base64');
      const hash = createHash('sha1').update(buf).digest('hex').slice(0, 10);
      im.file = `${im.style}-${hash}.${EXT[m[1]]}`;
      await fs.writeFile(path.join(dir, im.file), buf);
    }
    const file = path.join(dir, path.basename(im.file));
    if (im.file !== path.basename(im.file)) throw new LibraryError('Bad image file name');
    const meta = await sharp(file)
      .metadata()
      .catch(() => null);
    if (!meta) throw new LibraryError(`Missing screenshot for "${im.style}"`);
    if (meta.width !== def.width || meta.height !== def.height)
      throw new LibraryError(
        `The "${im.style}" screenshot is ${meta.width}x${meta.height} but the app is ${def.width}x${def.height}. Every style's screenshot must be the same size.`,
      );
  }

  await fs.writeFile(path.join(dir, 'app.json'), JSON.stringify(def, null, 2) + '\n');
  // Remove screenshots this app no longer uses.
  const keep = new Set(['app.json', ...def.images.map((i) => i.file)]);
  for (const f of await fs.readdir(dir)) {
    if (!keep.has(f) && /\.(png|jpe?g|webp)$/i.test(f)) await fs.rm(path.join(dir, f)).catch(() => undefined);
  }
  return def;
};
