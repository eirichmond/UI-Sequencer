import { staticFile } from 'remotion';
import {
  SCREENSHOT_APPS_DIR,
  screenshotAppSchema,
  type Hotspot,
  type ScreenshotAppDef,
} from '../../registry/apps/screenshot/schema';

/** One screenshot in the editor: an existing file, or a newly dropped one. */
export type DraftImage = { style: string; file?: string; src: string; dataUrl?: string };

/** What the hotspot editor edits. Becomes a ScreenshotAppDef on save. */
export type Draft = {
  id: string;
  label: string;
  width: number;
  height: number;
  pixelRatio: 1 | 2 | 3;
  ratioNote: string;
  showWindowFrame: boolean;
  visibleHeight?: number;
  images: DraftImage[];
  hotspots: Hotspot[];
};

export const emptyDraft = (id = '', label = ''): Draft => ({
  id,
  label,
  width: 0,
  height: 0,
  pixelRatio: 2,
  ratioNote: '',
  showWindowFrame: false,
  images: [],
  hotspots: [],
});

export const draftFromDef = (def: ScreenshotAppDef): Draft => ({
  id: def.id,
  label: def.label,
  width: def.width,
  height: def.height,
  pixelRatio: def.pixelRatio,
  ratioNote: '',
  showWindowFrame: def.showWindowFrame,
  visibleHeight: def.visibleHeight,
  images: def.images.map((i) => ({ style: i.style, file: i.file, src: staticFile(`${SCREENSHOT_APPS_DIR}/${def.id}/${i.file}`) })),
  hotspots: structuredClone(def.hotspots),
});

/** The definition as it would be saved (new images get their file name from the server). */
export const defFromDraft = (d: Draft): ScreenshotAppDef => ({
  id: d.id,
  label: d.label,
  images: d.images.map((i) => ({ style: i.style, file: i.file ?? 'new' })),
  width: d.width,
  height: d.height,
  pixelRatio: d.pixelRatio,
  showWindowFrame: d.showWindowFrame,
  ...(d.visibleHeight && d.visibleHeight < d.height ? { visibleHeight: d.visibleHeight } : {}),
  hotspots: d.hotspots,
});

export const validateDraft = (d: Draft): string[] => {
  if (d.images.length === 0) return ['Drop a screenshot first.'];
  const r = screenshotAppSchema.safeParse(defFromDraft(d));
  return r.success ? [] : r.error.issues.map((i) => `${i.path.join('.') || 'app'}: ${i.message}`);
};

export const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** Reads a dropped file: data URL, size and raw bytes. */
export const readImageFile = async (file: File) => {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
  const size = await new Promise<{ w: number; h: number }>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => reject(new Error(`${file.name} isn't an image the browser can read`));
    img.src = dataUrl;
  });
  return { bytes, dataUrl, ...size };
};
