import React from 'react';
import { Img, staticFile } from 'remotion';
import type { AppRenderProps, ChatMessage, Rect } from '../../types';
import { textBoxView, textCss, type TextStyle } from '../../../text/layout';
import { SCREENSHOT_APPS_DIR, type ScreenshotAppDef } from './schema';
import { screenshotLayout, toDesktop, type ScreenshotLayout } from './layout';
import { chatView } from './chat';

export const imageFileFor = (def: ScreenshotAppDef, style: string) =>
  (def.images.find((i) => i.style === style) ?? def.images[0]).file;

export const imageSrc = (def: ScreenshotAppDef, style: string) =>
  staticFile(`${SCREENSHOT_APPS_DIR}/${def.id}/${imageFileFor(def, style)}`);

/** Desktop rect to coordinates inside the screenshot's content area. */
const local = (l: ScreenshotLayout, r: Rect): React.CSSProperties => ({
  position: 'absolute',
  left: r.x - l.content.x,
  top: r.y - l.content.y,
  width: r.w,
  height: r.h,
});

/** A window-sized crop of the screenshot, shifted so `offsetY` (desktop px) of the image shows at the crop's top. */
const Crop: React.FC<{ src: string; l: ScreenshotLayout; box: Rect; imageY: number; fullHeight: number }> = ({ src, l, box, imageY, fullHeight }) => (
  <div style={{ ...local(l, box), overflow: 'hidden' }}>
    <Img
      src={src}
      style={{ position: 'absolute', left: -(box.x - l.content.x), top: -imageY, width: l.content.w, height: fullHeight }}
    />
  </div>
);

const Lines: React.FC<{ lines: { text: string }[]; style: TextStyle; colour: string; scrollY?: number }> = ({ lines, style, colour, scrollY = 0 }) => (
  <>
    {lines.map((line, i) => (
      <div
        key={i}
        style={{ ...textCss(style), position: 'absolute', left: 0, top: i * style.lineHeight - scrollY, color: colour }}
      >
        {line.text}
      </div>
    ))}
  </>
);

/**
 * Draws a Simple app: the screenshot, fixed, with live overlays only inside
 * hotspots (typed text, pressed buttons, scrolled areas, chat bubbles).
 */
export const ScreenshotApp: React.FC<AppRenderProps<Record<string, never>> & { def: ScreenshotAppDef }> = ({ def, style, state }) => {
  const l = screenshotLayout(def);
  const src = imageSrc(def, style);
  const fullHeight = def.height * l.scale;
  const scrollRange = fullHeight - l.content.h;
  const chatRegion = def.hotspots.find((h) => h.kind === 'region' && h.chatStyle);
  const messages: ChatMessage[] = state.messages;

  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: l.content.w, height: l.content.h, overflow: 'hidden' }}>
      <Img src={src} style={{ position: 'absolute', left: 0, top: 0, width: l.content.w, height: fullHeight }} />

      {/* Tall screenshots: whatever is below the scroll area belongs to the bottom of the image. */}
      {scrollRange > 0
        ? def.hotspots
            .filter((h) => h.kind === 'scrollable')
            .slice(0, 1)
            .map((h) => {
              const r = toDesktop(h.rect, l);
              const below: Rect = { x: l.content.x, y: r.y + r.h, w: l.content.w, h: l.content.y + l.content.h - (r.y + r.h) };
              return below.h > 0 ? (
                <Crop key={`below-${h.name}`} src={src} l={l} box={below} imageY={below.y - l.content.y + scrollRange} fullHeight={fullHeight} />
              ) : null;
            })
        : null}

      {def.hotspots.map((h) => {
        const r = toDesktop(h.rect, l);
        if (h.kind === 'scrollable' && scrollRange > 0) {
          const s = Math.min(scrollRange, Math.max(0, state.scroll[h.name] ?? 0));
          return <Crop key={h.name} src={src} l={l} box={r} imageY={r.y - l.content.y + s} fullHeight={fullHeight} />;
        }
        if (h.kind === 'button' && state.pressed === h.name && h.pressedStyle !== 'none') {
          return (
            <div
              key={h.name}
              style={{
                ...local(l, r),
                borderRadius: (h.radiusPx ?? 0) * l.scale,
                background: h.pressedStyle === 'lighten' ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.16)',
              }}
            />
          );
        }
        if (h.kind === 'text-input' && h.textStyle) {
          const typed = state.inputs[h.name] ?? '';
          if (!typed) return null;
          const area = l.targets[h.name];
          const ts = l.textStyles![h.name];
          const view = textBoxView(typed, ts, area);
          const ph = h.textStyle.placeholderToHide;
          return (
            <React.Fragment key={h.name}>
              {ph ? <div style={{ ...local(l, toDesktop(ph, l)), background: ph.fill }} /> : null}
              <div style={{ ...local(l, area), overflow: 'hidden' }}>
                <Lines lines={view.lines} style={ts} colour={h.textStyle.color} scrollY={view.scrollY} />
              </div>
            </React.Fragment>
          );
        }
        return null;
      })}

      {chatRegion?.chatStyle && messages.length > 0
        ? (() => {
            const c = chatRegion.chatStyle;
            const r = toDesktop(chatRegion.rect, l);
            const v = chatView(messages, c, r, l.scale);
            return (
              <div style={{ ...local(l, r), overflow: 'hidden', background: c.background || undefined }}>
                {v.bubbles.map((b) => (
                  <div
                    key={b.id}
                    style={{
                      position: 'absolute',
                      left: b.x,
                      top: b.y,
                      width: b.w,
                      height: b.h,
                      borderRadius: v.radius,
                      background: b.role === 'user' ? c.userBubble : c.assistantBubble,
                    }}
                  >
                    {b.thinking ? (
                      <div style={{ position: 'absolute', left: v.pad, top: v.pad + (v.text.lineHeight - v.dot) / 2, display: 'flex', gap: v.dot }}>
                        {[0, 1, 2].map((i) => {
                          const d = (b.thinking!.phase - i / 3 + 1) % 1;
                          const lift = Math.max(0, Math.sin(d * Math.PI * 2));
                          return (
                            <div
                              key={i}
                              style={{ width: v.dot, height: v.dot, borderRadius: v.dot / 2, background: c.assistantText, opacity: 0.3 + 0.6 * lift }}
                            />
                          );
                        })}
                      </div>
                    ) : (
                      <div style={{ position: 'absolute', left: v.pad, top: v.pad, right: 0, bottom: 0 }}>
                        <Lines lines={b.lines} style={v.text} colour={b.role === 'user' ? c.userText : c.assistantText} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            );
          })()
        : null}
    </div>
  );
};
