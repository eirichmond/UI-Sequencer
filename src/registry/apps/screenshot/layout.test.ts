import { describe, expect, it } from 'vitest';
import { screenshotLayout } from './layout';
import { chatView } from './chat';
import { screenshotAppModule } from '.';
import { DEFAULT_CHAT_STYLE, DEFAULT_TEXT_STYLE, screenshotAppSchema, type ScreenshotAppDef } from './schema';

const def: ScreenshotAppDef = {
  id: 'notes',
  label: 'Notes',
  images: [{ style: 'light', file: 'light.png' }],
  width: 2400,
  height: 2000,
  visibleHeight: 1400,
  pixelRatio: 2,
  showWindowFrame: false,
  hotspots: [
    { name: 'search', kind: 'text-input', rect: { x: 100, y: 100, w: 800, h: 80 }, textStyle: { ...DEFAULT_TEXT_STYLE, fontSizePx: 30, lineHeight: 1.5, paddingPx: { top: 10, left: 20 } } },
    { name: 'go', kind: 'button', rect: { x: 1000, y: 100, w: 100, h: 80 }, pressedStyle: 'darken' },
    { name: 'list', kind: 'scrollable', rect: { x: 0, y: 200, w: 600, h: 1200 } },
  ],
};

describe('screenshot app layout', () => {
  it('shows a Retina screenshot at its point size on the 1920 desktop, centred', () => {
    const l = screenshotLayout(def);
    // 1200 x 700 points, x 4/3 = 1600 x 933: too tall for the 900px area, so it shrinks to fit.
    expect(l.scale).toBeCloseTo(900 / 1400, 5);
    expect(l.content.h).toBe(900);
    expect(l.window.x).toBe(Math.round(40 + (1840 - l.content.w) / 2));
    expect(l.frameless).toBe(true);
  });

  it('maps hotspots to desktop targets, text inputs inside their padding', () => {
    const l = screenshotLayout(def);
    const s = l.scale;
    expect(l.targets.go).toEqual({ x: l.content.x + 1000 * s, y: l.content.y + 100 * s, w: 100 * s, h: 80 * s });
    expect(l.targets.search.x).toBeCloseTo(l.content.x + 120 * s);
    expect(l.targets.search.w).toBeCloseTo(760 * s);
    expect(l.textStyles!.search.fontSize).toBeCloseTo(30 * s);
    expect(l.textStyles!.search.lineHeight).toBeCloseTo(45 * s);
    expect(l.scrollMax!.list).toBeCloseTo(600 * s);
  });

  it('cannot scroll when the screenshot is no taller than the window', () => {
    const l = screenshotLayout({ ...def, visibleHeight: undefined });
    expect(l.scrollMax!.list).toBe(0);
  });

  it('becomes an app module whose targets are the hotspots', () => {
    const m = screenshotAppModule(def);
    expect(m.modes).toEqual(['simple']);
    expect(m.targets.map((t) => t.name)).toEqual(['search', 'go', 'list']);
    expect(m.styles).toEqual([{ id: 'light', label: 'Light' }]);
    expect(m.caretColour?.('light', 'search')).toBe(DEFAULT_TEXT_STYLE.color);
    expect(screenshotAppModule(def)).toBe(m);
  });

  it('rejects duplicate names and text inputs without a style', () => {
    const bad = screenshotAppSchema.safeParse({
      ...def,
      hotspots: [def.hotspots[1], def.hotspots[1], { name: 'x', kind: 'text-input', rect: { x: 0, y: 0, w: 5, h: 5 } }],
    });
    expect(bad.success).toBe(false);
    expect(bad.error?.issues.map((i) => i.message)).toEqual(['Two hotspots are called "go"', 'Text inputs need a text style']);
  });
});

describe('chat bubbles', () => {
  const msgs = [
    { id: 'u', role: 'user' as const, text: 'Hello there' },
    { id: 'a', role: 'assistant' as const, text: 'Hi! '.repeat(40) },
  ];
  it('puts your messages on the right and replies on the left', () => {
    const v = chatView(msgs, DEFAULT_CHAT_STYLE, { w: 800, h: 2000 }, 0.5);
    expect(v.bubbles[0].x + v.bubbles[0].w).toBeCloseTo(800 - 10);
    expect(v.bubbles[1].x).toBeCloseTo(10);
    expect(v.bubbles[1].lines.length).toBeGreaterThan(1);
    expect(v.bubbles[1].w).toBeLessThanOrEqual(800 * 0.78);
  });
  it('pins to the bottom once the messages overflow', () => {
    const v = chatView(msgs, DEFAULT_CHAT_STYLE, { w: 400, h: 100 }, 0.5);
    const last = v.bubbles[v.bubbles.length - 1];
    expect(last.y + last.h + 10).toBeCloseTo(100);
  });
});
