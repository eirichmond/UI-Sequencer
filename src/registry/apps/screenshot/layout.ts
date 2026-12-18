import { DESKTOP_WIDTH } from '../../../schema/project';
import { MENU_BAR_HEIGHT, WINDOW_TITLE_BAR } from '../../../scene/ui';
import type { TextStyle } from '../../../text/layout';
import type { AppLayout, Rect } from '../../types';
import type { ChatStyle, Hotspot, HotspotTextStyle, ScreenshotAppDef, ShotRect } from './schema';

/** The desktop is laid out like a 1440pt-wide Mac scaled up to 1920. */
export const DESKTOP_PER_POINT = DESKTOP_WIDTH / 1440;

/** Where windows may go: below the menu bar, above the dock, with a margin. */
const AREA = { x: 40, y: MENU_BAR_HEIGHT + 24, w: DESKTOP_WIDTH - 80, h: 900 };

export type ScreenshotLayout = AppLayout & {
  /** The screenshot's visible area on the desktop. */
  content: Rect;
  /** Desktop px per screenshot px. */
  scale: number;
  /** Visible height in screenshot px. */
  visibleHeight: number;
};

export const visibleHeightOf = (def: ScreenshotAppDef) => Math.min(def.height, def.visibleHeight ?? def.height);

/** Screenshot px to desktop px for a rect. */
export const toDesktop = (r: ShotRect, l: Pick<ScreenshotLayout, 'content' | 'scale'>): Rect => ({
  x: l.content.x + r.x * l.scale,
  y: l.content.y + r.y * l.scale,
  w: r.w * l.scale,
  h: r.h * l.scale,
});

export const textStyleFor = (t: HotspotTextStyle, scale: number): TextStyle => ({
  fontSize: t.fontSizePx * scale,
  fontWeight: t.fontWeight,
  lineHeight: t.fontSizePx * t.lineHeight * scale,
});

export const chatTextStyle = (c: ChatStyle, scale: number): TextStyle => ({
  fontSize: c.fontSizePx * scale,
  fontWeight: c.fontWeight,
  lineHeight: c.fontSizePx * c.lineHeight * scale,
});

/** The text area of a text input: its rect inside the padding (same padding left and right). */
export const textAreaOf = (h: Hotspot): ShotRect => {
  const pad = h.textStyle?.paddingPx ?? { top: 0, left: 0 };
  return {
    x: h.rect.x + pad.left,
    y: h.rect.y + pad.top,
    w: Math.max(1, h.rect.w - pad.left * 2),
    h: Math.max(1, h.rect.h - pad.top),
  };
};

/** How far a scrollable hotspot can scroll, in screenshot px. */
export const scrollMaxOf = (def: ScreenshotAppDef) => def.height - visibleHeightOf(def);

/**
 * Pure: where the screenshot sits on the desktop. It's shown at its real
 * size (points scaled to the 1920 desktop), shrunk if it wouldn't fit, and
 * centred in the space between the menu bar and the dock.
 */
export const screenshotLayout = (def: ScreenshotAppDef): ScreenshotLayout => {
  const visibleHeight = visibleHeightOf(def);
  const titleBar = def.showWindowFrame ? WINDOW_TITLE_BAR : 0;
  const natural = DESKTOP_PER_POINT / def.pixelRatio;
  const scale = Math.min(natural, AREA.w / def.width, (AREA.h - titleBar) / visibleHeight);
  const w = Math.round(def.width * scale);
  const h = Math.round(visibleHeight * scale);
  const window: Rect = {
    x: Math.round(AREA.x + (AREA.w - w) / 2),
    y: Math.round(AREA.y + (AREA.h - h - titleBar) / 2),
    w,
    h: h + titleBar,
  };
  const content: Rect = { x: window.x, y: window.y + titleBar, w, h };
  const l = { content, scale };

  const targets: Record<string, Rect> = {};
  const textStyles: Record<string, TextStyle> = {};
  const scrollMax: Record<string, number> = {};
  for (const hs of def.hotspots) {
    if (hs.kind === 'text-input' && hs.textStyle) {
      targets[hs.name] = toDesktop(textAreaOf(hs), l);
      textStyles[hs.name] = textStyleFor(hs.textStyle, scale);
    } else {
      targets[hs.name] = toDesktop(hs.rect, l);
    }
    if (hs.kind === 'scrollable') scrollMax[hs.name] = scrollMaxOf(def) * scale;
  }
  return { window, title: def.label, targets, textStyles, scrollMax, frameless: !def.showWindowFrame, content, scale, visibleHeight };
};
