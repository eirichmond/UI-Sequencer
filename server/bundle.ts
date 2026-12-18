import { bundle } from '@remotion/bundler';
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const ENTRY = path.join(ROOT, 'src/remotion/index.ts');
const WATCH = [path.join(ROOT, 'src'), path.join(ROOT, 'public'), path.join(ROOT, 'projects/demo.json')];

let cached: { url: string; builtAt: number } | null = null;
let building: Promise<string> | null = null;

const newestMtime = async (p: string): Promise<number> => {
  const st = await fs.stat(p).catch(() => null);
  if (!st) return 0;
  if (!st.isDirectory()) return st.mtimeMs;
  const entries = await fs.readdir(p);
  const times = await Promise.all(entries.map((e) => newestMtime(path.join(p, e))));
  return Math.max(st.mtimeMs, ...times);
};

/** Bundles the Remotion entry once, and again only when src/ or public/ changed.
 *  (Screenshot apps aren't bundled: render.ts copies them in for each export.) */
export const getBundle = async (onBundling?: () => void): Promise<string> => {
  const newest = Math.max(...(await Promise.all(WATCH.map(newestMtime))));
  if (cached && cached.builtAt >= newest) return cached.url;
  if (building) return building;
  onBundling?.();
  const startedAt = Date.now();
  building = bundle({ entryPoint: ENTRY, publicDir: path.join(ROOT, 'public') })
    .then((url) => {
      cached = { url, builtAt: startedAt };
      return url;
    })
    .finally(() => {
      building = null;
    });
  return building;
};
