import { z } from 'zod';
import { DEFAULT_WINDOW_RECT } from '../../../scene/ui';
import type { Rect } from '../../types';
import type { TextStyle } from '../../../text/layout';

/**
 * The browser window every web-page app shares: a tab strip with the traffic
 * lights, a toolbar with the address bar, and the page below. The window is
 * frameless (the tab strip replaces the title bar), so page apps place things
 * with pageRect() and pageLocal() rather than contentRect() and toLocal().
 */
export const TAB_STRIP_H = 46;
export const TOOLBAR_H = 54;
export const CHROME_H = TAB_STRIP_H + TOOLBAR_H;
export const TAB_W = 250;
export const TABS_X = 96;
export const ADDRESS_X = 150;
export const ADDRESS_RIGHT = 140;
export const ADDRESS_H = 36;
export const ADDRESS_ICON_W = 44;
export const ADDRESS_TEXT: TextStyle = { fontSize: 16, fontWeight: 400, lineHeight: 22, wrap: false };

export const browserChromeSchema = z.object({
  browserName: z.string().meta({ title: 'Browser name (menu bar)' }),
  url: z.string().meta({ title: 'Address' }),
  otherTabs: z.array(z.string()).meta({ title: 'Other tabs' }),
});
export type BrowserChromeProps = z.infer<typeof browserChromeSchema>;

export const chromeDefaults: BrowserChromeProps = { browserName: 'Wayfarer', url: 'example.com', otherTabs: [] };

export const browserWindow = (): Rect => DEFAULT_WINDOW_RECT;

/** The page area below the toolbar, in desktop coordinates. */
export const pageRect = (window: Rect = browserWindow()): Rect => ({
  x: window.x,
  y: window.y + CHROME_H,
  w: window.w,
  h: window.h - CHROME_H,
});

/** A desktop rect as an absolutely positioned box inside the page area. */
export const pageLocal = (r: Rect, window: Rect = browserWindow()): React.CSSProperties => {
  const p = pageRect(window);
  return { position: 'absolute', left: r.x - p.x, top: r.y - p.y, width: r.w, height: r.h };
};

/** The window-relative box of a chrome rect (the chrome is drawn at the window's top-left). */
export const windowLocal = (r: Rect, window: Rect = browserWindow()): React.CSSProperties => ({
  position: 'absolute',
  left: r.x - window.x,
  top: r.y - window.y,
  width: r.w,
  height: r.h,
});

export const addressPill = (window: Rect = browserWindow()): Rect => ({
  x: window.x + ADDRESS_X,
  y: window.y + TAB_STRIP_H + (TOOLBAR_H - ADDRESS_H) / 2,
  w: window.w - ADDRESS_X - ADDRESS_RIGHT,
  h: ADDRESS_H,
});

/** Targets every browser app has, and the address bar's text style. */
export const chromeTargets = (window: Rect = browserWindow()) => {
  const pill = addressPill(window);
  const navY = window.y + TAB_STRIP_H + (TOOLBAR_H - 32) / 2;
  return {
    targets: {
      addressBar: {
        x: pill.x + ADDRESS_ICON_W,
        y: pill.y + (ADDRESS_H - ADDRESS_TEXT.lineHeight) / 2,
        w: pill.w - ADDRESS_ICON_W * 2,
        h: ADDRESS_TEXT.lineHeight,
      },
      backButton: { x: window.x + 18, y: navY, w: 32, h: 32 },
      reloadButton: { x: window.x + 98, y: navY, w: 32, h: 32 },
      page: pageRect(window),
    } satisfies Record<string, Rect>,
    textStyles: { addressBar: ADDRESS_TEXT },
  };
};

export const chromeTargetDefs = [
  { name: 'addressBar', kind: 'text-input', label: 'Address bar' },
  { name: 'backButton', kind: 'button', label: 'Back button' },
  { name: 'reloadButton', kind: 'button', label: 'Reload button' },
  { name: 'page', kind: 'region', label: 'Whole page' },
] as const;

export const CHROME_PALETTES = {
  light: {
    strip: '#e6e6ea',
    tab: '#ffffff',
    toolbar: '#ffffff',
    pill: '#f0f0f3',
    text: '#1f2024',
    muted: '#6b6c75',
    border: '#d6d6dc',
    caret: '#2f6fe4',
  },
  dark: {
    strip: '#18191d',
    tab: '#2b2c31',
    toolbar: '#2b2c31',
    pill: '#1e1f23',
    text: '#ececf0',
    muted: '#9a9ba5',
    border: '#111215',
    caret: '#6c9df5',
  },
} as const;
export type ChromePalette = (typeof CHROME_PALETTES)[keyof typeof CHROME_PALETTES];
export const chromePalette = (style: string): ChromePalette =>
  CHROME_PALETTES[style as keyof typeof CHROME_PALETTES] ?? CHROME_PALETTES.light;
