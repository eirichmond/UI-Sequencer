import { loadFont } from '@remotion/fonts';
import { staticFile } from 'remotion';

/** Inter is the bundled system-UI-alike (SF Pro can't be bundled). Loaded from
 *  /public so the Player and the renderer use exactly the same files. */
export const UI_FONT = 'Inter';
export const UI_FONT_STACK = `${UI_FONT}, -apple-system, system-ui, sans-serif`;

const WEIGHTS = ['400', '500', '600', '700'] as const;

let loaded: Promise<unknown> | null = null;
export const ensureFonts = () => {
  if (!loaded) {
    loaded = Promise.all(
      WEIGHTS.map((weight) =>
        loadFont({ family: UI_FONT, url: staticFile(`fonts/Inter-${weight}.woff2`), weight, format: 'woff2' }),
      ),
    );
  }
  return loaded;
};

ensureFonts();
