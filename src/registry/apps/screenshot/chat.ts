import { layoutText, textWidth, type TextLine, type TextStyle } from '../../../text/layout';
import type { ChatMessage, Rect } from '../../types';
import type { ChatStyle } from './schema';
import { chatTextStyle } from './layout';

export type BubbleBox = {
  id: string;
  role: ChatMessage['role'];
  /** Relative to the region's top-left, desktop px. */
  x: number;
  y: number;
  w: number;
  h: number;
  lines: TextLine[];
  thinking?: { phase: number };
};

export type ChatView = { bubbles: BubbleBox[]; text: TextStyle; pad: number; radius: number; dot: number };

/**
 * Pure: where each chat bubble goes in a region. Messages stack from the top;
 * once they overflow, the stack is pinned to the bottom like a real chat.
 * Text is wrapped with the same metrics it's drawn with.
 */
export const chatView = (messages: ChatMessage[], style: ChatStyle, region: Pick<Rect, 'w' | 'h'>, scale: number): ChatView => {
  const text = chatTextStyle(style, scale);
  const pad = style.paddingPx * scale;
  const gap = style.gapPx * scale;
  const maxW = region.w * 0.78;
  const dot = Math.max(4, text.fontSize * 0.32);
  let y = gap;
  const bubbles: BubbleBox[] = messages.map((m) => {
    let w: number;
    let h: number;
    let lines: TextLine[] = [];
    if (m.thinking) {
      w = dot * 5 + pad * 2;
      h = text.lineHeight + pad * 2;
    } else {
      const visible = m.visibleChars === undefined ? m.text : m.text.slice(0, m.visibleChars);
      lines = layoutText(visible, text, Math.max(10, maxW - pad * 2));
      const widest = Math.max(textWidth(' ', text), ...lines.map((l) => l.width));
      w = Math.min(maxW, widest + pad * 2);
      h = lines.length * text.lineHeight + pad * 2;
    }
    const x = m.role === 'user' ? region.w - gap - w : gap;
    const box: BubbleBox = { id: m.id, role: m.role, x, y, w, h, lines, thinking: m.thinking ? { phase: m.thinkingPhase ?? 0 } : undefined };
    y += h + gap;
    return box;
  });
  const overflow = y - region.h;
  if (overflow > 0) bubbles.forEach((b) => (b.y -= overflow));
  return { bubbles, text, pad, radius: style.radiusPx * scale, dot };
};
